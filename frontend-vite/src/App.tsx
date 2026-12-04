import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from '@/components/Layout';
import { OverviewPage } from '@/pages/OverviewPage';
import { LivePipelinePage } from '@/pages/LivePipelinePage';
import { CallsPage } from '@/pages/CallsPage';
import { CallDetailPage } from '@/pages/CallDetailPage';
import { VoiceShieldLabPage } from '@/pages/VoiceShieldLabPage';
import { TestHistoryPage } from '@/pages/TestHistoryPage';
import { EventsPage } from '@/pages/EventsPage';
import { SystemPage } from '@/pages/SystemPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/live" element={<LivePipelinePage />} />
            <Route path="/calls" element={<CallsPage />} />
            <Route path="/calls/:id" element={<CallDetailPage />} />
            <Route path="/models/voiceshield" element={<VoiceShieldLabPage />} />
            <Route path="/models/history" element={<TestHistoryPage />} />
            <Route path="/events" element={<EventsPage />} />
            <Route path="/system" element={<SystemPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
