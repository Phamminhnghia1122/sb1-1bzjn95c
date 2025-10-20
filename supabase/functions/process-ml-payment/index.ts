import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface PaymentRequest {
  licenseId: string;
  planName: string;
  price: number;
  userId: string;
  botId: string;
}

interface PaymentResponse {
  success: boolean;
  message: string;
  paymentId?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const paymentData: PaymentRequest = await req.json();

    if (!paymentData.licenseId || !paymentData.planName || !paymentData.userId) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Missing required payment information',
        }),
        {
          status: 400,
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json',
          },
        }
      );
    }

    const mockPaymentId = `payment_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const expiresAt =
      paymentData.planName === 'monthly'
        ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
        : paymentData.planName === 'yearly'
        ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
        : null;

    const { error: licenseError } = await supabase
      .from('ml_bot_licenses')
      .update({
        license_type: paymentData.planName,
        status: 'paid_active',
        payment_required: false,
        paid_at: new Date().toISOString(),
        expires_at: expiresAt,
        price_paid: paymentData.price,
        payment_method: 'stripe',
        updated_at: new Date().toISOString(),
      })
      .eq('id', paymentData.licenseId);

    if (licenseError) {
      console.error('License update error:', licenseError);
      throw new Error('Failed to update license');
    }

    const { error: paymentRecordError } = await supabase
      .from('ml_bot_payments')
      .insert({
        user_id: paymentData.userId,
        license_id: paymentData.licenseId,
        amount: paymentData.price,
        currency: 'USD',
        payment_method: 'stripe',
        payment_provider_id: mockPaymentId,
        status: 'completed',
        payment_date: new Date().toISOString(),
        metadata_json: {
          plan_name: paymentData.planName,
          bot_id: paymentData.botId,
        },
      });

    if (paymentRecordError) {
      console.error('Payment record error:', paymentRecordError);
    }

    const { error: botError } = await supabase
      .from('bots')
      .update({ status: 'active' })
      .eq('id', paymentData.botId);

    if (botError) {
      console.error('Bot activation error:', botError);
    }

    await supabase.from('ml_bot_usage_logs').insert({
      bot_id: paymentData.botId,
      user_id: paymentData.userId,
      action: 'license_upgraded',
      details_json: {
        plan_name: paymentData.planName,
        price: paymentData.price,
        payment_id: mockPaymentId,
      },
    });

    const { error: alertError } = await supabase.from('alerts').insert({
      user_id: paymentData.userId,
      bot_id: paymentData.botId,
      alert_type: 'new_trade',
      title: 'ML Bot License Activated!',
      message: `Your ${paymentData.planName} license has been activated. Your bot is now running with unlimited AI-powered trading.`,
      severity: 'info',
    });

    if (alertError) {
      console.error('Alert creation error:', alertError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Payment processed successfully',
        paymentId: mockPaymentId,
      }),
      {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Payment processing error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: error instanceof Error ? error.message : 'Payment processing failed',
      }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
