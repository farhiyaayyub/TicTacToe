export function readJson(storage, key) {
  try {
    return JSON.parse(storage.getItem(key));
  } catch (error) {
    return null;
  }
}

export function writeJson(storage, key, value) {
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch (error) {
  }
}

export function removeKey(storage, key) {
  try {
    storage.removeItem(key);
  } catch (error) {
  }
}
