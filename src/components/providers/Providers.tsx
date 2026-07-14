'use client';

import ReduxProvider from './ReduxProvider';
import SWRProvider from './SWRProvider';

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ReduxProvider>
      <SWRProvider>{children}</SWRProvider>
    </ReduxProvider>
  );
}
