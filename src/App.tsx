/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import Layout from './components/Layout';
import { FirebaseProvider } from './components/FirebaseProvider';

export default function App() {
  return (
    <FirebaseProvider>
      <div className="font-sans text-slate-900 bg-[#f8fafc] min-h-screen selection:bg-blue-100 selection:text-blue-900">
        <Layout />
      </div>
    </FirebaseProvider>
  );
}

