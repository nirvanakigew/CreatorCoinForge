
import Layout from "@/components/Layout";
import Notifications from "@/components/Notifications";
import { useAccount } from 'wagmi';

export default function Activity() {
  const { address } = useAccount();

  return (
    <Layout>
      <div className="max-w-4xl mx-auto p-6">
        {address ? (
          <Notifications userId={address} />
        ) : (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-gray-400 text-lg">🔗</span>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Connect Wallet</h3>
            <p className="text-gray-500">Connect your wallet to view notifications and activity.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
