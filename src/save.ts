export type ForestSave = {
  done: number[];
  route: string;
  witness: string;
  spawn: number;
  finished: boolean;
};
export type DiveSave = {
  stage:
    "meet" | "host" | "song" | "eda" | "escort" | "pump" | "ending" | "free";
  done: number[];
  spawn: number;
  choice: "channel" | "beacon" | null;
  valves: number;
};
export type Save = {
  dive?: DiveSave;
  stage: number;
  forest?: ForestSave;
  jobs?: number[];
  echoes?: number[];
  choice: string;
  den: boolean;
  found: number[];
};
const store = "driftfall-one";
export async function checkpoint(
  value?: Save,
  slot = "auto",
): Promise<Save | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(store, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("slots");
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result,
        tx = db.transaction("slots", value ? "readwrite" : "readonly"),
        slots = tx.objectStore("slots");
      const req = value ? slots.put(value, slot) : slots.get(slot);
      tx.oncomplete = () => {
        db.close();
        resolve(value ?? req.result);
      };
      tx.onabort = () => {
        db.close();
        reject(tx.error);
      };
    };
  });
}
