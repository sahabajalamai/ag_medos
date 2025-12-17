'use client';

import { useState, useEffect } from 'react';

// ===== Type Definitions =====
interface StatCardData {
  id: string;
  value: string;
  label: string;
  change: string;
  changeType: 'positive' | 'neutral' | 'negative';
  icon: 'patients' | 'appointments' | 'notes' | 'coverage';
}

interface ActivityItem {
  id: string;
  title: string;
  meta: string;
  iconType: 'create' | 'update' | 'audit' | 'security';
  timestamp: Date;
}

interface AppointmentItem {
  id: string;
  time: string;
  period: 'AM' | 'PM';
  patientName: string;
  appointmentType: string;
  status: 'confirmed' | 'pending' | 'cancelled';
}

interface PatientItem {
  id: string;
  name: string;
  patientId: string;
  initials: string;
}

interface SecurityFeature {
  id: string;
  title: string;
  status: string;
  icon: string;
}

// ===== Dashboard Component =====
export default function DashboardPage() {
  const [stats, setStats] = useState<StatCardData[]>([
    {
      id: '1',
      value: '1,247',
      label: 'Total Patients',
      change: '+12% this month',
      changeType: 'positive',
      icon: 'patients',
    },
    {
      id: '2',
      value: '34',
      label: "Today's Appointments",
      change: '8 pending',
      changeType: 'neutral',
      icon: 'appointments',
    },
    {
      id: '3',
      value: '892',
      label: 'Clinical Notes',
      change: '+5 today',
      changeType: 'positive',
      icon: 'notes',
    },
    {
      id: '4',
      value: '80%',
      label: 'Test Coverage',
      change: 'HIPAA Compliant',
      changeType: 'positive',
      icon: 'coverage',
    },
  ]);

  const [activities, setActivities] = useState<ActivityItem[]>([
    {
      id: '1',
      title: 'New patient registered',
      meta: 'Sarah Miller • 2 minutes ago',
      iconType: 'create',
      timestamp: new Date(),
    },
    {
      id: '2',
      title: 'Clinical note updated',
      meta: 'John Doe • 15 minutes ago',
      iconType: 'update',
      timestamp: new Date(),
    },
    {
      id: '3',
      title: 'Audit log generated',
      meta: 'System • 1 hour ago',
      iconType: 'audit',
      timestamp: new Date(),
    },
    {
      id: '4',
      title: 'PHI redaction applied',
      meta: 'Security • 2 hours ago',
      iconType: 'security',
      timestamp: new Date(),
    },
  ]);

  const [appointments] = useState<AppointmentItem[]>([
    {
      id: '1',
      time: '09:00',
      period: 'AM',
      patientName: 'John Doe',
      appointmentType: 'Annual Checkup',
      status: 'confirmed',
    },
    {
      id: '2',
      time: '10:30',
      period: 'AM',
      patientName: 'Sarah Miller',
      appointmentType: 'Follow-up Visit',
      status: 'confirmed',
    },
    {
      id: '3',
      time: '02:00',
      period: 'PM',
      patientName: 'Robert Johnson',
      appointmentType: 'Consultation',
      status: 'pending',
    },
    {
      id: '4',
      time: '03:30',
      period: 'PM',
      patientName: 'Emily Davis',
      appointmentType: 'Lab Results Review',
      status: 'confirmed',
    },
  ]);

  const [recentPatients] = useState<PatientItem[]>([
    { id: '1', name: 'John Doe', patientId: 'P-2024-001', initials: 'JD' },
    { id: '2', name: 'Sarah Miller', patientId: 'P-2024-002', initials: 'SM' },
    {
      id: '3',
      name: 'Robert Johnson',
      patientId: 'P-2024-003',
      initials: 'RJ',
    },
  ]);

  const securityFeatures: SecurityFeature[] = [
    {
      id: '1',
      title: 'Content Security Policy',
      status: 'Nonce-based CSP Active',
      icon: 'shield',
    },
    {
      id: '2',
      title: 'PHI Redaction',
      status: 'Automatic Sanitization',
      icon: 'lock',
    },
    {
      id: '3',
      title: 'Audit Trail',
      status: 'Immutable Logging',
      icon: 'document',
    },
    {
      id: '4',
      title: 'RBAC',
      status: 'Role-Based Access',
      icon: 'user',
    },
  ];

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      // Randomly update a stat
      if (Math.random() > 0.7) {
        setStats((prevStats) =>
          prevStats.map((stat) => {
            if (stat.id === '1' && Math.random() > 0.5) {
              const currentValue = parseInt(stat.value.replace(/,/g, ''));
              const newValue = currentValue + Math.floor(Math.random() * 3);
              return { ...stat, value: newValue.toLocaleString() };
            }
            return stat;
          })
        );
      }
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  // Simulate new activities
  useEffect(() => {
    const activityTemplates: {
      title: string;
      meta: string;
      iconType: 'create' | 'update' | 'audit' | 'security';
    }[] = [
      {
        title: 'Patient check-in completed',
        meta: 'Reception • Just now',
        iconType: 'create',
      },
      {
        title: 'Lab results uploaded',
        meta: 'Laboratory • Just now',
        iconType: 'update',
      },
      {
        title: 'Prescription sent',
        meta: 'Pharmacy • Just now',
        iconType: 'create',
      },
      {
        title: 'Appointment scheduled',
        meta: 'Scheduling • Just now',
        iconType: 'create',
      },
      {
        title: 'Medical record updated',
        meta: 'Records • Just now',
        iconType: 'update',
      },
    ];

    const interval = setInterval(() => {
      const template =
        activityTemplates[
          Math.floor(Math.random() * activityTemplates.length)
        ]!;
      const newActivity: ActivityItem = {
        id: Date.now().toString(),
        timestamp: new Date(),
        title: template.title,
        meta: template.meta,
        iconType: template.iconType,
      };

      setActivities((prev) => [newActivity, ...prev.slice(0, 4)]);
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-gray-200 bg-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-[1920px] items-center justify-between gap-8 px-8">
          <div className="flex items-center gap-4">
            <div className="flex items-center justify-center">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <rect width="32" height="32" rx="8" fill="url(#gradient)" />
                <path
                  d="M16 8V24M8 16H24"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <defs>
                  <linearGradient id="gradient" x1="0" y1="0" x2="32" y2="32">
                    <stop offset="0%" stopColor="#667eea" />
                    <stop offset="100%" stopColor="#764ba2" />
                  </linearGradient>
                </defs>
              </svg>
            </div>
            <span className="bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-xl font-bold text-transparent">
              MedOS
            </span>
            <span className="rounded-full bg-green-100 px-2 py-1 text-xs font-semibold tracking-wide text-green-700 uppercase">
              HIPAA Compliant
            </span>
          </div>

          <div className="flex flex-1 gap-1">
            <a
              href="#"
              className="rounded-lg bg-gradient-to-br from-[rgba(102,126,234,0.1)] to-[rgba(118,75,162,0.1)] px-4 py-2 font-medium text-[#667eea]"
            >
              Dashboard
            </a>
            <a
              href="#"
              className="rounded-lg px-4 py-2 font-medium text-gray-600 hover:bg-gray-50 hover:text-[#667eea]"
            >
              Patients
            </a>
            <a
              href="#"
              className="rounded-lg px-4 py-2 font-medium text-gray-600 hover:bg-gray-50 hover:text-[#667eea]"
            >
              Clinical Notes
            </a>
            <a
              href="#"
              className="rounded-lg px-4 py-2 font-medium text-gray-600 hover:bg-gray-50 hover:text-[#667eea]"
            >
              Analytics
            </a>
          </div>

          <div className="flex items-center gap-4">
            <button className="relative flex h-10 w-10 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 hover:text-[#667eea]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
              </svg>
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full border-2 border-white bg-red-500"></span>
            </button>
            <div className="flex cursor-pointer items-center gap-2 rounded-xl px-2 py-1 hover:bg-gray-50">
              <img
                src="https://ui-avatars.com/api/?name=Dr+Smith&background=667eea&color=fff"
                alt="User"
                className="h-9 w-9 rounded-full border-2 border-gray-200"
              />
              <span className="font-medium text-gray-700">Dr. Smith</span>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="mx-auto flex min-h-[calc(100vh-64px)] max-w-[1920px]">
        {/* Sidebar */}
        <aside className="flex w-[280px] flex-col gap-8 overflow-y-auto border-r border-gray-200 bg-white p-8">
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold tracking-wide text-gray-500 uppercase">
              Quick Actions
            </h3>
            <button className="flex items-center gap-2 rounded-lg bg-gradient-to-br from-[#667eea] to-[#764ba2] px-4 py-2 font-medium text-white transition-all hover:shadow-md">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" />
              </svg>
              New Patient
            </button>
            <button className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 font-medium text-gray-700 transition-all hover:border-[#667eea] hover:text-[#667eea]">
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path d="M9 2a1 1 0 000 2h2a1 1 0 100-2H9z" />
                <path
                  fillRule="evenodd"
                  d="M4 5a2 2 0 012-2 3 3 0 003 3h2a3 3 0 003-3 2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V5zm3 4a1 1 0 000 2h.01a1 1 0 100-2H7zm3 0a1 1 0 000 2h3a1 1 0 100-2h-3zm-3 4a1 1 0 100 2h.01a1 1 0 100-2H7zm3 0a1 1 0 100 2h3a1 1 0 100-2h-3z"
                  clipRule="evenodd"
                />
              </svg>
              Clinical Note
            </button>
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold tracking-wide text-gray-500 uppercase">
              Recent Patients
            </h3>
            <div className="flex flex-col gap-2">
              {recentPatients.map((patient) => (
                <div
                  key={patient.id}
                  className="flex cursor-pointer items-center gap-2 rounded-lg p-2 transition-all hover:bg-gray-50"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[#667eea] to-[#764ba2] text-sm font-semibold text-white">
                    {patient.initials}
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">
                      {patient.name}
                    </div>
                    <div className="text-xs text-gray-500">
                      ID: {patient.patientId}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold tracking-wide text-gray-500 uppercase">
              System Status
            </h3>
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]"></span>
                <span>API Connected</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]"></span>
                <span>Audit Logging</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_0_3px_rgba(16,185,129,0.2)]"></span>
                <span>PHI Redaction</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Dashboard Content */}
        <main className="flex flex-1 flex-col gap-8 overflow-y-auto p-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.id}
                className="flex gap-4 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg"
              >
                <div
                  className={`flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl ${
                    stat.icon === 'patients'
                      ? 'bg-gradient-to-br from-[rgba(102,126,234,0.1)] to-[rgba(118,75,162,0.1)] text-[#667eea]'
                      : stat.icon === 'appointments'
                        ? 'bg-gradient-to-br from-green-50 to-emerald-50 text-green-600'
                        : stat.icon === 'notes'
                          ? 'bg-gradient-to-br from-amber-50 to-orange-50 text-amber-600'
                          : 'bg-gradient-to-br from-blue-50 to-indigo-50 text-blue-600'
                  }`}
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    {stat.icon === 'patients' && (
                      <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                    )}
                    {stat.icon === 'appointments' && (
                      <path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM9 14H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2zm-8 4H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2z" />
                    )}
                    {stat.icon === 'notes' && (
                      <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z" />
                    )}
                    {stat.icon === 'coverage' && (
                      <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
                    )}
                  </svg>
                </div>
                <div className="flex flex-1 flex-col gap-1">
                  <div className="text-3xl leading-none font-bold text-gray-900">
                    {stat.value}
                  </div>
                  <div className="text-sm font-medium text-gray-600">
                    {stat.label}
                  </div>
                  <div
                    className={`text-xs font-semibold ${
                      stat.changeType === 'positive'
                        ? 'text-green-600'
                        : 'text-gray-500'
                    }`}
                  >
                    {stat.change}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Content Grid - Activity & Appointments */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Recent Activity */}
            <div className="flex flex-col gap-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">
                  Recent Activity
                </h2>
                <button className="text-sm font-semibold text-[#667eea] hover:text-[#5568d3]">
                  View All
                </button>
              </div>
              <div className="flex flex-col gap-4">
                {activities.map((activity) => (
                  <div
                    key={activity.id}
                    className="flex gap-4 rounded-lg p-4 transition-all hover:bg-gray-50"
                  >
                    <div
                      className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg ${
                        activity.iconType === 'create'
                          ? 'bg-green-100 text-green-600'
                          : activity.iconType === 'update'
                            ? 'bg-blue-100 text-blue-600'
                            : activity.iconType === 'audit'
                              ? 'bg-amber-100 text-amber-600'
                              : 'bg-gradient-to-br from-[rgba(102,126,234,0.1)] to-[rgba(118,75,162,0.1)] text-[#667eea]'
                      }`}
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="currentColor"
                      >
                        <path d="M8 4a1 1 0 011 1v2h2a1 1 0 110 2h-2v2a1 1 0 11-2 0V9H5a1 1 0 110-2h2V5a1 1 0 011-1z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium text-gray-900">
                        {activity.title}
                      </div>
                      <div className="mt-1 text-xs text-gray-500">
                        {activity.meta}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Upcoming Appointments */}
            <div className="flex flex-col gap-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">
                  Upcoming Appointments
                </h2>
                <button className="text-sm font-semibold text-[#667eea] hover:text-[#5568d3]">
                  View Calendar
                </button>
              </div>
              <div className="flex flex-col gap-4">
                {appointments.map((appointment) => (
                  <div
                    key={appointment.id}
                    className="flex items-center gap-4 rounded-xl border border-gray-200 p-4 transition-all hover:border-[#667eea] hover:shadow-sm"
                  >
                    <div className="flex min-w-[64px] flex-col items-center rounded-lg bg-gray-50 p-2">
                      <div className="text-lg leading-none font-bold text-gray-900">
                        {appointment.time}
                      </div>
                      <div className="text-xs font-semibold text-gray-500">
                        {appointment.period}
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold text-gray-900">
                        {appointment.patientName}
                      </div>
                      <div className="mt-1 text-xs text-gray-600">
                        {appointment.appointmentType}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold tracking-wide uppercase ${
                        appointment.status === 'confirmed'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {appointment.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Security & Compliance */}
          <div className="flex flex-col gap-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">
                Security & Compliance
              </h2>
              <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold tracking-wide text-green-700 uppercase">
                All Systems Operational
              </span>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {securityFeatures.map((feature) => (
                <div
                  key={feature.id}
                  className="flex gap-4 rounded-xl bg-gray-50 p-4 transition-all hover:bg-white hover:shadow-sm"
                >
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#667eea] to-[#764ba2] text-white">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 1.944A11.954 11.954 0 012.166 5C2.056 5.649 2 6.319 2 7c0 5.225 3.34 9.67 8 11.317C14.66 16.67 18 12.225 18 7c0-.682-.057-1.35-.166-2.001A11.954 11.954 0 0110 1.944zM11 14a1 1 0 11-2 0 1 1 0 012 0zm0-7a1 1 0 10-2 0v3a1 1 0 102 0V7z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-gray-900">
                      {feature.title}
                    </div>
                    <div className="mt-1 text-xs text-gray-600">
                      {feature.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
