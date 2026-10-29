'use client';

import { useRequireRole } from '@/hooks/useRequireRole';

export default function TeacherDashboard() {
  const { user } = useRequireRole(['teacher', 'TEACHER', 'admin', 'ADMIN']);

  if (!user) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-gray-900">Teacher Dashboard</h1>
      <p className="text-gray-600">Welcome, Professor {user?.full_name}.</p>
      
      <div className="bg-white p-6 rounded-lg shadow mt-6">
        <h2 className="text-xl font-semibold mb-4">Class Performance Analytics</h2>
        <p className="text-gray-500">Student analytics and progress tracking will appear here.</p>
      </div>
    </div>
  );
}
