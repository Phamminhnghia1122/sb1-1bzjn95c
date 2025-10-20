import { Activity } from 'lucide-react';

export function Monitor() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Giám Sát Real-Time</h1>
        <p className="text-gray-600 mt-1">Theo dõi hoạt động bot trực tiếp</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
        <Activity className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Real-Time Monitoring</h3>
        <p className="text-gray-600">
          Tính năng giám sát real-time đang được phát triển và sẽ sớm có mặt
        </p>
      </div>
    </div>
  );
}
