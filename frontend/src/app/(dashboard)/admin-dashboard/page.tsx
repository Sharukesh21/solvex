'use client';

import { useRequireRole } from '@/hooks/useRequireRole';

export default function AdminDashboard() {
  const { user } = useRequireRole(['admin', 'ADMIN']);

  if (!user) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
      <p className="text-gray-600">Platform Administration Panel</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
          <h2 className="text-xl font-semibold mb-2">User Management</h2>
          <p className="text-gray-500">Manage students and teachers.</p>
        </div>
        <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
          <h2 className="text-xl font-semibold mb-2">Content Management</h2>
          <p className="text-gray-500">Update chapters, formulas, and PYQs.</p>
        </div>
      </div>
    </div>
  );
}
