import { NavLink, Outlet } from 'react-router-dom';
import { Activity, History, List, Server, Shield, FlaskConical, Radio } from 'lucide-react';
import { useGatewayStore } from '@/stores/gateway-store';
import { useEffect } from 'react';
import { getWebsocketUrl } from '@/lib/api';

function SidebarLink({
  to,
  icon: Icon,
  children,
  end = false,
}: {
  to: string;
  icon: React.ElementType;
  children: React.ReactNode;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? 'bg-neutral-950 text-white'
            : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-950'
        }`
      }
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{children}</span>
    </NavLink>
  );
}

export function Layout() {
  const connect = useGatewayStore((s) => s.connectWebsocket);
  const disconnect = useGatewayStore((s) => s.disconnectWebsocket);
  const status = useGatewayStore((s) => s.status);

  useEffect(() => {
    connect(getWebsocketUrl());
    return () => disconnect();
  }, [connect, disconnect]);

  return (
    <div className="flex min-h-screen bg-white text-neutral-950">
      {/* Sidebar */}
      <aside className="w-60 shrink-0 border-r border-neutral-200 bg-neutral-50/70 flex flex-col">
        <div className="h-14 shrink-0 flex items-center justify-between px-5 border-b border-neutral-200">
          <div className="flex items-center gap-2 font-semibold text-sm tracking-tight text-neutral-950">
            <Shield className="w-4 h-4 text-neutral-950" />
            <span>VoiceShield</span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full border ${
              status === 'ONLINE'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-neutral-100 text-neutral-500 border-neutral-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                status === 'ONLINE' ? 'bg-emerald-600' : 'bg-neutral-400'
              }`}
            />
            {status === 'ONLINE' ? 'Live' : 'Offline'}
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
          <div>
            <h3 className="px-3 text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5">
              Overview
            </h3>
            <div className="space-y-0.5">
              <SidebarLink to="/" icon={Activity} end>
                Pipeline Overview
              </SidebarLink>
              <SidebarLink to="/live" icon={Radio}>
                Live Pipeline
              </SidebarLink>
            </div>
          </div>

          <div>
            <h3 className="px-3 text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5">
              Calls
            </h3>
            <div className="space-y-0.5">
              <SidebarLink to="/calls" icon={History}>
                Call History
              </SidebarLink>
            </div>
          </div>

          <div>
            <h3 className="px-3 text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5">
              VoiceShield Model
            </h3>
            <div className="space-y-0.5">
              <SidebarLink to="/models/voiceshield" icon={FlaskConical}>
                VoiceShield Lab
              </SidebarLink>
              <SidebarLink to="/models/history" icon={History}>
                Test History
              </SidebarLink>
            </div>
          </div>

          <div>
            <h3 className="px-3 text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5">
              System
            </h3>
            <div className="space-y-0.5">
              <SidebarLink to="/events" icon={List}>
                Events
              </SidebarLink>
              <SidebarLink to="/system" icon={Server}>
                System
              </SidebarLink>
            </div>
          </div>
        </nav>

        <div className="p-4 border-t border-neutral-200 text-[11px] text-neutral-400">
          VoiceShield Audio Protection
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 bg-white">
        <Outlet />
      </main>
    </div>
  );
}
