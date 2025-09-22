
import Layout from "@/components/Layout";
import { Search as SearchIcon } from "lucide-react";

export default function Search() {
  return (
    <Layout>
      <div className="p-6">
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <SearchIcon className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Search</h3>
          <p className="text-gray-500">Search functionality coming soon...</p>
        </div>
      </div>
    </Layout>
  );
}
