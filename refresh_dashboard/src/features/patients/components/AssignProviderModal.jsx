import { useState } from 'react';
import { X, User, AlertCircle, Search, Check, Loader2, MapPin } from 'lucide-react';
import { useAssignProvider } from '../hooks';
import { useProviders } from '@/features/providers';

export function AssignProviderModal({ isOpen, onClose, patient }) {
  const [selectedProviderId, setSelectedProviderId] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState('');

  // Filter providers by patient's location_id
  const { data: providersResponse, isLoading: isLoadingProviders } = useProviders({
    search: searchQuery,
    ...(patient?.location_id && { location_id: patient.location_id }),
  });
  const providers = providersResponse?.data || [];

  const { mutate: assignProvider, isPending } = useAssignProvider();

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!selectedProviderId) {
      setError('Please select a provider');
      return;
    }

    assignProvider(
      {
        patient_id: patient.id,
        provider_id: selectedProviderId,
      },
      {
        onSuccess: (response) => {
          if (response.code === 200) {
            setSelectedProviderId(null);
            setSearchQuery('');
            onClose();
          }
        },
        onError: (err) => {
          setError(err.response?.data?.message || 'Failed to assign provider');
        },
      }
    );
  };

  const handleClose = () => {
    setSelectedProviderId(null);
    setSearchQuery('');
    setError('');
    onClose();
  };

  const getProviderName = (provider) => {
    if (provider?.firstname && provider?.lastname) {
      return `${provider.firstname} ${provider.lastname}`;
    }
    return provider?.name || 'Unknown';
  };

  if (!isOpen) return null;

  const patientName = patient?.firstname && patient?.lastname
    ? `${patient.firstname} ${patient.lastname}`
    : patient?.name || 'Unknown';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="relative bg-card rounded-2xl shadow-xl w-full max-w-md mx-4 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border/50">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <User className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Assign Provider</h2>
              <p className="text-sm text-muted-foreground">For {patientName}</p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 overflow-y-auto flex-1">
          {/* Current Provider Info */}
          {patient?.provider && (
            <div className="p-3 bg-muted/30 rounded-xl">
              <p className="text-xs text-muted-foreground mb-2">Current Provider</p>
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-white shadow-sm flex items-center justify-center overflow-hidden">
                  {patient.provider.image_url && !patient.provider.image_url.includes('placeholder') ? (
                    <img
                      src={patient.provider.image_url}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-bold text-primary">
                      {patient.provider.firstname?.charAt(0).toUpperCase() || 'P'}
                    </span>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {getProviderName(patient.provider)}
                  </p>
                  <p className="text-xs text-muted-foreground">ID: #{patient.provider.id}</p>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Location Info */}
          {patient?.location && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800">
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400">
                <MapPin className="h-4 w-4" />
                <p className="text-sm font-medium">
                  Showing providers from: {patient.location.name}
                </p>
              </div>
            </div>
          )}

          {/* Search Input */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Select Provider
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search providers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                disabled={isPending}
                className="w-full rounded-xl border border-border bg-background h-11 pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>

          {/* Providers List */}
          <div className="space-y-2">
            {isLoadingProviders ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 text-primary animate-spin" />
              </div>
            ) : providers.length === 0 ? (
              <div className="text-center py-8">
                <User className="h-10 w-10 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No providers found</p>
              </div>
            ) : (
              <div className="max-h-[240px] overflow-y-auto space-y-2 pr-1">
                {providers.map((provider) => {
                  const isSelected = selectedProviderId === provider.id;
                  const isCurrentProvider = patient?.provider?.id === provider.id;

                  return (
                    <button
                      key={provider.id}
                      type="button"
                      onClick={() => {
                        setSelectedProviderId(provider.id);
                        if (error) setError('');
                      }}
                      disabled={isPending}
                      className={`w-full p-3 rounded-xl border transition-all text-left flex items-center gap-3 ${
                        isSelected
                          ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                          : 'border-border/50 bg-muted/20 hover:bg-muted/40'
                      } ${isPending ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      {/* Provider Avatar */}
                      <div className="h-10 w-10 rounded-lg bg-white shadow-sm flex items-center justify-center overflow-hidden shrink-0">
                        {provider.image_url && !provider.image_url.includes('placeholder') ? (
                          <img
                            src={provider.image_url}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-sm font-bold text-primary">
                            {provider.firstname?.charAt(0).toUpperCase() || 'P'}
                          </span>
                        )}
                      </div>

                      {/* Provider Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-foreground truncate">
                            {getProviderName(provider)}
                          </p>
                          {isCurrentProvider && (
                            <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground">
                              Current
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {provider.email}
                        </p>
                        {provider.location?.name && (
                          <p className="text-xs text-muted-foreground truncate flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3" />
                            {provider.location.name}
                          </p>
                        )}
                      </div>

                      {/* Selection Indicator */}
                      <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-primary bg-primary'
                          : 'border-border'
                      }`}>
                        {isSelected && <Check className="h-3 w-3 text-white" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-muted/30 border-t border-border/50 flex items-center gap-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="flex-1 h-11 rounded-xl border border-border text-foreground text-sm font-medium hover:bg-muted transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            onClick={handleSubmit}
            disabled={isPending || !selectedProviderId}
            className="flex-1 h-11 rounded-xl bg-primary text-white text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {isPending ? 'Assigning...' : 'Assign Provider'}
          </button>
        </div>
      </div>
    </div>
  );
}
