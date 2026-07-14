import type { Metadata } from 'next';

import { ToasterProvider } from '@/components/material-master/Toaster';
import '@/styles/globals.scss';


export const metadata: Metadata = {
  title: 'Material Master · BhriguOne',
  description: 'Material Identity & MFG Versions UI',
};

export default function MaterialMasterLayout({ children }: { children: React.ReactNode }) {
  return <ToasterProvider>{children}</ToasterProvider>;
}
