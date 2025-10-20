import { X, Zap, AlertCircle, Clock, CheckCircle } from 'lucide-react';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  botName: string;
};

export function LiveTradingActivationModal({ isOpen, onClose, onConfirm, botName }: Props) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Zap className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Activate Live Trading</h2>
              <p className="text-sm text-gray-600">Start your 3-day free trial</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-200 rounded-xl p-6">
            <div className="flex items-start gap-3 mb-4">
              <Clock className="w-6 h-6 text-blue-600 flex-shrink-0 mt-1" />
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  3-Day Free Trial Included
                </h3>
                <p className="text-gray-700">
                  Activate live trading for "<strong>{botName}</strong>" and get 3 full days to test real trading with real money. No payment required upfront.
                </p>
              </div>
            </div>

            <div className="bg-white rounded-lg p-4">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-3xl font-bold text-blue-600">3</div>
                  <div className="text-xs text-gray-600 mt-1">Days Free</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-green-600">72</div>
                  <div className="text-xs text-gray-600 mt-1">Hours Trial</div>
                </div>
                <div>
                  <div className="text-3xl font-bold text-purple-600">∞</div>
                  <div className="text-xs text-gray-600 mt-1">Predictions</div>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-gray-900">What happens next:</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                  1
                </div>
                <div>
                  <p className="font-medium text-gray-900">Trial Starts Immediately</p>
                  <p className="text-sm text-gray-600">Your bot switches to live trading mode with full AI capabilities</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                  2
                </div>
                <div>
                  <p className="font-medium text-gray-900">Test for 3 Days</p>
                  <p className="text-sm text-gray-600">Trade with real money and see real results</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="flex-shrink-0 w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-bold">
                  3
                </div>
                <div>
                  <p className="font-medium text-gray-900">Decide to Continue</p>
                  <p className="text-sm text-gray-600">After 3 days, upgrade to keep trading or switch back to testing mode for free</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-green-900">
                <strong>You can switch back to training or testing mode anytime</strong> and keep using those features for free forever. Training and testing never require payment.
              </div>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-amber-900">
                <strong>Important:</strong> Live trading uses real money from your MT5 account. Make sure your risk management settings are properly configured before activating.
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-200 p-6 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition font-semibold"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition font-semibold flex items-center justify-center gap-2"
          >
            <Zap className="w-5 h-5" />
            Activate Live Trading
          </button>
        </div>
      </div>
    </div>
  );
}
