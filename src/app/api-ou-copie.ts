import { httpResource } from '@angular/common/http';
import { computed } from '@angular/core';

/** Interroge l'API ; si elle ne répond pas, lit la copie JSON faite par enregistrer.mjs. */
export function apiOuCopie<T>(url: () => string | undefined, copie: string) {
  const api = httpResource<T[] | { data: T[] }>(() => {
    const adresse = url();
    return adresse ? { url: adresse, timeout: 5000 } : undefined;
  });
  const secours = httpResource<T[] | { data: T[] }>(() => (api.error() ? copie : undefined));
  const source = computed(() => (api.error() ? secours : api));
  return {
    value: computed(() => {
      const reponse = source();
      const corps = reponse.hasValue() ? reponse.value() : [];
      return Array.isArray(corps) ? corps : corps.data;
    }),
    isLoading: computed(() => source().isLoading()),
    error: computed(() => source().error()),
    reload: () => api.reload(),
  };
}
