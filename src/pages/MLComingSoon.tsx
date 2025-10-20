import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTranslation } from 'react-i18next';
import { supabase } from '../lib/supabase';
import {
  Brain,
  Sparkles,
  TrendingUp,
  Target,
  Zap,
  ArrowLeft,
  Bell,
  CheckCircle,
  AlertCircle
} from 'lucide-react';

export function MLComingSoon() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [isInWaitlist, setIsInWaitlist] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    loadMessage();
    checkWaitlistStatus();
  }, []);

  async function loadMessage() {
    try {
      const { data } = await supabase.rpc('get_ml_bot_launch_message', {
        p_language: i18n.language
      });

      if (data) {
        setMessage(data);
      }
    } catch (error) {
      console.error('Error loading message:', error);
      setMessage(
        i18n.language === 'vi'
          ? 'Đang nâng cấp hệ thống ML để đảm bảo hiệu suất tốt nhất. Sắp ra mắt!'
          : 'ML system is being upgraded to ensure best performance. Coming soon!'
      );
    }
  }

  async function checkWaitlistStatus() {
    if (!user) return;

    try {
      const { data: authUser } = await supabase.auth.getUser();
      const userEmail = authUser.user?.email;

      if (userEmail) {
        setEmail(userEmail);

        const { data } = await supabase
          .from('launch_waitlist')
          .select('id')
          .eq('email', userEmail)
          .maybeSingle();

        setIsInWaitlist(!!data);
      }
    } catch (error) {
      console.error('Error checking waitlist:', error);
    }
  }

  async function handleJoinWaitlist() {
    if (!email) {
      alert('Vui lòng nhập email');
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.from('launch_waitlist').insert({
        user_id: user?.id,
        email: email,
      });

      if (error) {
        if (error.code === '23505') {
          alert('Email này đã được đăng ký!');
        } else {
          throw error;
        }
      } else {
        setIsInWaitlist(true);
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      }
    } catch (error) {
      console.error('Error joining waitlist:', error);
      alert('Có lỗi xảy ra, vui lòng thử lại');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="max-w-4xl w-full">
        <button
          onClick={() => navigate('/dashboard')}
          className="mb-6 flex items-center gap-2 text-gray-600 hover:text-gray-900 transition"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Quay lại Dashboard</span>
        </button>

        <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-8 text-white text-center">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-white/20 rounded-full mb-4 backdrop-blur-sm">
              <Brain className="w-12 h-12" />
            </div>
            <h1 className="text-3xl font-bold mb-2">ML-Powered Trading Bot</h1>
            <p className="text-blue-100 text-lg">Sắp ra mắt!</p>
          </div>

          <div className="p-8">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-6 mb-8">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-1" />
                <div>
                  <h3 className="font-bold text-amber-900 mb-2 text-lg">
                    Đang nâng cấp hệ thống ML
                  </h3>
                  <p className="text-amber-800 leading-relaxed">{message}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center mb-4">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">AI-Powered Predictions</h3>
                <p className="text-sm text-gray-700">
                  Machine learning phân tích hàng triệu nến để dự đoán chính xác
                </p>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
                <div className="w-12 h-12 bg-green-500 rounded-lg flex items-center justify-center mb-4">
                  <Target className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">High Accuracy</h3>
                <p className="text-sm text-gray-700">
                  Win rate trên 65% được đảm bảo qua backtest nghiêm ngặt
                </p>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
                <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center mb-4">
                  <TrendingUp className="w-6 h-6 text-white" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2">Adaptive Strategy</h3>
                <p className="text-sm text-gray-700">
                  Tự động thích nghi với điều kiện thị trường thay đổi
                </p>
              </div>
            </div>

            <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl p-6 text-white mb-6">
              <div className="flex items-center gap-3 mb-3">
                <Zap className="w-6 h-6" />
                <h3 className="text-lg font-bold">Dùng thử miễn phí khi ra mắt!</h3>
              </div>
              <p className="text-blue-100 text-sm">
                Giao dịch hoàn toàn miễn phí cho đến lần thắng đầu tiên. Chỉ thanh toán khi bạn đã
                thấy kết quả thực tế!
              </p>
            </div>

            {showSuccess && (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 flex items-center gap-3">
                <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0" />
                <p className="text-green-800 font-medium">
                  Đã đăng ký thành công! Chúng tôi sẽ thông báo cho bạn khi ML Bot ra mắt.
                </p>
              </div>
            )}

            {!isInWaitlist ? (
              <div className="bg-gray-50 rounded-xl p-6 border border-gray-200">
                <div className="flex items-center gap-3 mb-4">
                  <Bell className="w-6 h-6 text-blue-600" />
                  <h3 className="font-bold text-gray-900 text-lg">Nhận thông báo khi ra mắt</h3>
                </div>
                <p className="text-gray-600 mb-4 text-sm">
                  Để lại email để được thông báo ngay khi ML Bot chính thức ra mắt
                </p>
                <div className="flex gap-3">
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    onClick={handleJoinWaitlist}
                    disabled={loading}
                    className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition disabled:opacity-50 font-medium"
                  >
                    {loading ? 'Đang gửi...' : 'Đăng ký'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-green-50 border border-green-200 rounded-xl p-6">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle className="w-6 h-6 text-green-600" />
                  <h3 className="font-bold text-green-900 text-lg">Đã đăng ký thông báo</h3>
                </div>
                <p className="text-green-700">
                  Email <span className="font-medium">{email}</span> đã được đăng ký. Chúng tôi sẽ
                  thông báo cho bạn ngay khi ML Bot ra mắt!
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
