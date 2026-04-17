export const imageCache = new Map();
export const imageListeners = new Map();
export const dictCache = new Map();
export const wikiCache = new Map();

export const notifyImageListeners = (id) => {
  if (imageListeners.has(id)) {
    const state = imageCache.get(id);
    imageListeners.get(id).forEach(fn => fn(state));
  }
};

export const updateImageCache = (id, stateOverrides) => {
  const currentState = imageCache.get(id) || { status: 'idle', url: null, errorMsg: '' };
  imageCache.set(id, { ...currentState, ...stateOverrides });
  notifyImageListeners(id);
};
