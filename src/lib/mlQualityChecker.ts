import { supabase } from './supabase';
import { getSystemSettings } from './featureFlagService';
import type { Database } from './database.types';

type MLModel = Database['public']['Tables']['ml_models']['Row'];

interface QualityCheckResult {
  meetsThreshold: boolean;
  qualityScore: number;
  checks: {
    winRate: { passed: boolean; value: number; required: number };
    sharpeRatio: { passed: boolean; value: number; required: number };
    maxDrawdown: { passed: boolean; value: number; required: number };
    profitFactor: { passed: boolean; value: number; required: number };
    accuracy: { passed: boolean; value: number; required: number };
    f1Score: { passed: boolean; value: number; required: number };
  };
  overallReadiness: number;
}

export async function checkModelQuality(modelId: string): Promise<QualityCheckResult | null> {
  const { data: model, error } = await supabase
    .from('ml_models')
    .select('*')
    .eq('id', modelId)
    .maybeSingle();

  if (error || !model) {
    console.error('Error fetching model:', error);
    return null;
  }

  const settings = await getSystemSettings();
  const thresholds = settings.ml_bot_quality_thresholds;

  const checks = {
    winRate: {
      passed: (model.win_rate || 0) >= thresholds.min_win_rate,
      value: model.win_rate || 0,
      required: thresholds.min_win_rate,
    },
    sharpeRatio: {
      passed: (model.sharpe_ratio || 0) >= thresholds.min_sharpe_ratio,
      value: model.sharpe_ratio || 0,
      required: thresholds.min_sharpe_ratio,
    },
    maxDrawdown: {
      passed: (model.max_drawdown || 100) <= thresholds.max_drawdown,
      value: model.max_drawdown || 100,
      required: thresholds.max_drawdown,
    },
    profitFactor: {
      passed: (model.profit_factor || 0) >= thresholds.min_profit_factor,
      value: model.profit_factor || 0,
      required: thresholds.min_profit_factor,
    },
    accuracy: {
      passed: (model.accuracy || 0) >= 60,
      value: model.accuracy || 0,
      required: 60,
    },
    f1Score: {
      passed: (model.f1_score || 0) >= 0.65,
      value: model.f1_score || 0,
      required: 0.65,
    },
  };

  const { data: qualityScore } = await supabase.rpc('calculate_model_quality_score', {
    p_model_id: modelId,
  });

  const passedChecks = Object.values(checks).filter((check) => check.passed).length;
  const totalChecks = Object.keys(checks).length;
  const overallReadiness = (passedChecks / totalChecks) * 100;

  const meetsThreshold = Object.values(checks).every((check) => check.passed);

  await supabase
    .from('ml_models')
    .update({
      quality_score: qualityScore || 0,
      meets_threshold: meetsThreshold,
      updated_at: new Date().toISOString(),
    })
    .eq('id', modelId);

  return {
    meetsThreshold,
    qualityScore: qualityScore || 0,
    checks,
    overallReadiness,
  };
}

export async function checkAllModelsQuality(): Promise<QualityCheckResult[]> {
  const { data: models, error } = await supabase
    .from('ml_models')
    .select('id')
    .eq('status', 'production');

  if (error || !models) {
    console.error('Error fetching models:', error);
    return [];
  }

  const results: QualityCheckResult[] = [];

  for (const model of models) {
    const result = await checkModelQuality(model.id);
    if (result) {
      results.push(result);
    }
  }

  return results;
}

export async function getMLSystemReadiness(): Promise<{
  ready: boolean;
  readinessScore: number;
  productionModels: number;
  modelsPassingThreshold: number;
  bestModel: any;
  recommendations: string[];
}> {
  const { data: productionModels, error } = await supabase
    .from('ml_models')
    .select('*')
    .eq('status', 'production')
    .order('quality_score', { ascending: false });

  if (error || !productionModels) {
    return {
      ready: false,
      readinessScore: 0,
      productionModels: 0,
      modelsPassingThreshold: 0,
      bestModel: null,
      recommendations: ['Chưa có models nào trong production'],
    };
  }

  const modelsPassingThreshold = productionModels.filter((m) => m.meets_threshold).length;
  const bestModel = productionModels[0];

  const readinessScore =
    productionModels.length > 0
      ? productionModels.reduce((sum, m) => sum + (m.quality_score || 0), 0) /
        productionModels.length
      : 0;

  const recommendations: string[] = [];

  if (productionModels.length === 0) {
    recommendations.push('Cần train ít nhất 1 model production');
  }

  if (modelsPassingThreshold === 0) {
    recommendations.push('Chưa có model nào đạt ngưỡng chất lượng yêu cầu');
  }

  if (bestModel && (bestModel.win_rate || 0) < 65) {
    recommendations.push(`Win rate tốt nhất: ${bestModel.win_rate}% - cần đạt 65%`);
  }

  if (bestModel && (bestModel.sharpe_ratio || 0) < 1.5) {
    recommendations.push(`Sharpe ratio tốt nhất: ${bestModel.sharpe_ratio} - cần đạt 1.5`);
  }

  if (bestModel && (bestModel.max_drawdown || 100) > 15) {
    recommendations.push(`Max drawdown: ${bestModel.max_drawdown}% - cần giảm xuống dưới 15%`);
  }

  const ready = modelsPassingThreshold > 0 && readinessScore >= 85;

  if (ready) {
    recommendations.push('Hệ thống đã sẵn sàng cho public launch!');
  }

  return {
    ready,
    readinessScore: Math.round(readinessScore),
    productionModels: productionModels.length,
    modelsPassingThreshold,
    bestModel,
    recommendations,
  };
}

export async function setModelProduction(modelId: string, isProduction: boolean): Promise<boolean> {
  const { error } = await supabase
    .from('ml_models')
    .update({
      is_production: isProduction,
      status: isProduction ? 'production' : 'testing',
      updated_at: new Date().toISOString(),
    })
    .eq('id', modelId);

  if (error) {
    console.error('Error updating model production status:', error);
    return false;
  }

  return true;
}

export async function getProductionModels(): Promise<MLModel[]> {
  const { data, error } = await supabase
    .from('ml_models')
    .select('*')
    .eq('status', 'production')
    .eq('is_production', true)
    .order('quality_score', { ascending: false });

  if (error) {
    console.error('Error fetching production models:', error);
    return [];
  }

  return data || [];
}

export async function getModelPerformanceHistory(
  modelId: string,
  days: number = 30
): Promise<any[]> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const { data, error } = await supabase
    .from('ml_predictions')
    .select('*')
    .eq('model_id', modelId)
    .gte('prediction_time', startDate.toISOString())
    .order('prediction_time', { ascending: true });

  if (error) {
    console.error('Error fetching model performance history:', error);
    return [];
  }

  return data || [];
}
