import { FlaskConical } from 'lucide-react';

export function Backtest() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Backtest</h1>
        <p className="text-gray-600 mt-1">Kiểm tra chiến lược với dữ liệu lịch sử</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
        <FlaskConical className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Backtest Module</h3>
        <p className="text-gray-600">
          Tính năng backtest đang được phát triển và sẽ sớm có mặt
        </p>
      </div>
    </div>
  );
}
