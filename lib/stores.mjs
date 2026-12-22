import stores from "@/stores.json";

export const storeById = (id) => stores.find((s) => s.store_id === id);

export function findStore(id, passwd) {
  const s = storeById(id);
  return s && s.store_passwd === passwd ? s : null;
}

export const firstStore = () => stores[0];
