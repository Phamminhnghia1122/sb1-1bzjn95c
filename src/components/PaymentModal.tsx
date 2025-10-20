import { useState, useEffect } from 'react';
import { X, Check, Zap, Crown, Sparkles, CreditCard } from 'lucide-react';
import { getPricingPlans, upgradeLicense, activateBotAfterPayment, createPaymentRecord } from '../lib/mlBotLicenseService';

type PricingPlan = {
  id: string;
  plan_name: string;
  display_name: string;
  price: number;
  billing_cycle: 'month' | 'year' | 'once';
  features_json: string[];
  discount_percent: number;
};

type Props = {
  isOpen: boolean;
  onClose: () => void;
  licenseId: string;
  botId: string;
  botName: string;
  winningTradeProfit?: number;
};

export function PaymentModal({
  isOpen,
  onClose,
  licenseId,
  botId,
  botName,
  winningTradeProfit,
}: Props) {
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadPricingPlans();
    }
  }, [isOpen]);

  const loadPricingPlans = async () => {
    const data = await getPricingPlans();
    setPlans(data);
  };

  const handleUpgrade = async () => {
    if (!selectedPlan) return;

    setProcessing(true);

    const plan = plans.find((p) => p.plan_name === selectedPlan);
    if (!plan) return;

    const mockPaymentId = `payment_${Date.now()}`;

    const success = await upgradeLicense(licenseId, plan.plan_name, plan.price, 'stripe');

    if (success) {
      await createPaymentRecord(
        licenseId,
        licenseId,
        plan.price,
        'stripe',
        mockPaymentId
      );
      await activateBotAfterPayment(botId);

      alert(`Successfully upgraded to ${plan.display_name}! Your bot is now active.`);
      onClose();
      window.location.reload();
    } else {
      alert('Payment failed. Please try again.');
    }

    setProcessing(false);
  };

  if (!isOpen) return null;

  const getPlanIcon = (planName: string) => {
    switch (planName) {
      case 'monthly':
        return <Zap className="w-6 h-6" />;
      case 'yearly':
        return <Crown className="w-6 h-6" />;
      case 'lifetime':
        return <Sparkles className="w-6 h-6" />;
      default:
        return null;
    }
  };

  const getPlanColor = (planName: string) => {
    switch (planName) {
      case 'monthly':
        return 'border-blue-500 bg-blue-50';
      case 'yearly':
        return 'border-purple-500 bg-purple-50';
      case 'lifetime':
        return 'border-amber-500 bg-amber-50';
      default:
        return 'border-gray-300 bg-white';
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Unlock ML-Powered Trading</h2>
            {winningTradeProfit && (
              <p className="text-green-600 font-medium mt-1">
                Your first winning trade: +${winningTradeProfit.toFixed(2)}!
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <p className="text-blue-900 font-medium">
              Your ML bot "{botName}" has completed its trial. Upgrade now to continue
              unlimited AI-powered trading with real-time predictions!
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`border-2 rounded-xl p-6 cursor-pointer transition ${
                  selectedPlan === plan.plan_name
                    ? getPlanColor(plan.plan_name)
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedPlan(plan.plan_name)}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    {getPlanIcon(plan.plan_name)}
                    <span className="font-bold text-lg">{plan.display_name}</span>
                  </div>
                  {plan.discount_percent > 0 && (
                    <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded">
                      Save {plan.discount_percent}%
                    </span>
                  )}
                </div>

                <div className="mb-4">
                  <div className="text-4xl font-bold text-gray-900">
                    ${plan.price}
                  </div>
                  <div className="text-sm text-gray-600">
                    {plan.billing_cycle === 'once'
                      ? 'One-time payment'
                      : `per ${plan.billing_cycle}`}
                  </div>
                </div>

                <ul className="space-y-3 mb-6">
                  {plan.features_json.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                      <span className="text-sm text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>

                <div
                  className={`w-full py-3 rounded-lg font-semibold text-center transition ${
                    selectedPlan === plan.plan_name
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {selectedPlan === plan.plan_name ? 'Selected' : 'Select Plan'}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-gray-200 pt-6">
            <button
              onClick={handleUpgrade}
              disabled={!selectedPlan || processing}
              className="w-full bg-blue-600 text-white py-4 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <CreditCard className="w-5 h-5" />
              {processing ? 'Processing...' : 'Proceed to Payment'}
            </button>

            <p className="text-center text-sm text-gray-600 mt-4">
              Secure payment powered by Stripe • 7-day money-back guarantee
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
