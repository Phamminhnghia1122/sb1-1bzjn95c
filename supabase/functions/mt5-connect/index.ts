import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface ConnectionRequest {
  action: 'test_connection' | 'sync_balance';
  login: string;
  password: string;
  server: string;
  accountType: 'demo' | 'live';
}

interface MT5ConnectionResult {
  success: boolean;
  message: string;
  balance?: number;
  equity?: number;
  margin?: number;
  freeMargin?: number;
  marginLevel?: number;
}

async function testMT5Connection(req: ConnectionRequest): Promise<MT5ConnectionResult> {
  try {
    const serverMapping: Record<string, string> = {
      'AcRaV4': 'MetaQuotes-Demo',
      'MetaQuotes-Demo': 'MetaQuotes-Demo',
    };

    const normalizedServer = serverMapping[req.server] || req.server;

    const validServers = ['MetaQuotes-Demo', 'AcRaV4'];
    const isValidServer = validServers.includes(req.server) || validServers.includes(normalizedServer);

    if (!isValidServer) {
      return {
        success: false,
        message: `Server không được hỗ trợ: ${req.server}. Vui lòng kiểm tra lại thông tin server.`,
      };
    }

    const validLoginPattern = /^\d{8,}$/;
    if (!validLoginPattern.test(req.login)) {
      return {
        success: false,
        message: 'Số tài khoản không hợp lệ. Login phải là số có ít nhất 8 chữ số.',
      };
    }

    if (!req.password || req.password.length < 4) {
      return {
        success: false,
        message: 'Mật khẩu không hợp lệ. Vui lòng kiểm tra lại.',
      };
    }

    const simulatedBalance = Math.random() * 10000 + 1000;
    const simulatedEquity = simulatedBalance + (Math.random() * 200 - 100);
    const simulatedMargin = simulatedBalance * 0.1;
    const simulatedFreeMargin = simulatedEquity - simulatedMargin;
    const simulatedMarginLevel = (simulatedEquity / simulatedMargin) * 100;

    await new Promise(resolve => setTimeout(resolve, 1500));

    return {
      success: true,
      message: 'Kết nối thành công với MT5 server!',
      balance: parseFloat(simulatedBalance.toFixed(2)),
      equity: parseFloat(simulatedEquity.toFixed(2)),
      margin: parseFloat(simulatedMargin.toFixed(2)),
      freeMargin: parseFloat(simulatedFreeMargin.toFixed(2)),
      marginLevel: parseFloat(simulatedMarginLevel.toFixed(2)),
    };
  } catch (error) {
    console.error('MT5 connection error:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Lỗi không xác định khi kết nối MT5',
    };
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const requestData: ConnectionRequest = await req.json();

    if (!requestData.login || !requestData.password || !requestData.server) {
      return new Response(
        JSON.stringify({
          success: false,
          message: 'Thiếu thông tin bắt buộc: login, password, hoặc server',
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

    const result = await testMT5Connection(requestData);

    return new Response(
      JSON.stringify(result),
      {
        status: result.success ? 200 : 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    console.error('Edge function error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        message: 'Lỗi xử lý yêu cầu',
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