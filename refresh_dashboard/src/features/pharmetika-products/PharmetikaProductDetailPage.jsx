import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Package, Snowflake, FlaskConical, DollarSign, Calendar, Link2, MapPin, Pill, Hash, FileText } from 'lucide-react';
import { usePharmetikaProduct } from './hooks';
import { LoadingSpinner, ErrorMessage } from '@/shared/components/feedback';

export default function PharmetikaProductDetailPage() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: response, isLoading, error } = usePharmetikaProduct(id);
  const product = response?.data;

  // Format date
  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Format price
  const formatPrice = (price) => {
    if (price === null || price === undefined) return '—';
    return `$${Number(price).toFixed(2)}`;
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (error || !product) {
    return <ErrorMessage message={error?.message || 'Product not found'} />;
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate('/pharmetika-products')}
          className="h-10 w-10 rounded-xl flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">{product.name}</h1>
          <p className="text-muted-foreground font-mono">{product.identifier}</p>
        </div>
        <div className={`px-3 py-1.5 rounded-full text-sm font-medium ${
          product.is_active
            ? 'bg-green-100 text-green-700'
            : 'bg-gray-100 text-gray-700'
        }`}>
          {product.is_active ? 'Active' : 'Inactive'}
        </div>
      </div>

      {/* Product Details Card */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="p-6 border-b border-border bg-gradient-to-r from-primary/5 to-transparent">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            Product Details
          </h2>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Identifier */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Hash className="h-3 w-3" />
                Identifier
              </p>
              <p className="font-mono text-foreground">{product.identifier}</p>
            </div>

            {/* Unit of Measure */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Unit of Measure</p>
              <p className="text-foreground">{product.unit_of_measure || '—'}</p>
              {product.unit_of_measure_code && (
                <p className="text-xs text-muted-foreground">Code: {product.unit_of_measure_code}</p>
              )}
            </div>

            {/* Price */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                Pharmetika Price
              </p>
              <p className="text-lg font-semibold text-foreground">{formatPrice(product.pharmetika_price)}</p>
            </div>

            {/* Location */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Location
              </p>
              <p className="text-foreground">{product.location?.name || 'All Locations'}</p>
            </div>

            {/* Last Synced */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Last Synced
              </p>
              <p className="text-foreground">{formatDate(product.last_synced_at)}</p>
            </div>

            {/* Created */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                Created
              </p>
              <p className="text-foreground">{formatDate(product.createdAt)}</p>
            </div>
          </div>

          {/* Description */}
          {product.description && (
            <div className="mt-6 pt-6 border-t border-border">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1 mb-2">
                <FileText className="h-3 w-3" />
                Description
              </p>
              <p className="text-foreground">{product.description}</p>
            </div>
          )}

          {/* Flags */}
          <div className="mt-6 pt-6 border-t border-border">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Product Flags</p>
            <div className="flex flex-wrap gap-3">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
                product.requires_cold_pack
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-muted/50 border-border text-muted-foreground'
              }`}>
                <Snowflake className="h-5 w-5" />
                <span className="font-medium">Cold Pack Required</span>
                <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold ${
                  product.requires_cold_pack ? 'bg-blue-200' : 'bg-muted'
                }`}>
                  {product.requires_cold_pack ? 'Yes' : 'No'}
                </span>
              </div>
              <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
                product.require_reason_for_compounding
                  ? 'bg-purple-50 border-purple-200 text-purple-700'
                  : 'bg-muted/50 border-border text-muted-foreground'
              }`}>
                <FlaskConical className="h-5 w-5" />
                <span className="font-medium">GLP-1 (Reason Required)</span>
                <span className={`ml-2 px-2 py-0.5 rounded-full text-xs font-semibold ${
                  product.require_reason_for_compounding ? 'bg-purple-200' : 'bg-muted'
                }`}>
                  {product.require_reason_for_compounding ? 'Yes' : 'No'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Linked Medications Card */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="p-6 border-b border-border bg-gradient-to-r from-primary/5 to-transparent flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Link2 className="h-5 w-5 text-primary" />
            Linked Medications
          </h2>
          <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
            {product.linked_medications?.length || 0} medications
          </span>
        </div>
        <div className="p-6">
          {product.linked_medications && product.linked_medications.length > 0 ? (
            <div className="space-y-3">
              {product.linked_medications.map((med) => (
                <div
                  key={med.id}
                  onClick={() => navigate(`/medications/${med.id}`)}
                  className="flex items-center gap-4 p-4 rounded-xl border border-border hover:bg-muted/50 cursor-pointer transition-colors"
                >
                  <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 overflow-hidden">
                    {med.image_url ? (
                      <img src={med.image_url} alt={med.name} className="h-full w-full object-cover" />
                    ) : (
                      <Pill className="h-6 w-6 text-primary" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-foreground truncate">{med.name}</p>
                    {med.price && (
                      <p className="text-sm text-muted-foreground">${Number(med.price).toFixed(2)}</p>
                    )}
                  </div>
                  <div className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                    med.status === 1
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {med.status === 1 ? 'Active' : 'Inactive'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Link2 className="h-12 w-12 mx-auto mb-3 opacity-50" />
              <p>No medications linked to this product</p>
              <p className="text-sm mt-1">Link medications by editing them and selecting this Pharmetika product</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
