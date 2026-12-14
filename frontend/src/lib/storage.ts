const storagePrefix = 'App_';

const storage = {
  getToken: () => {
    const token = window.localStorage.getItem(`${storagePrefix}token`);
    if (!token) return null;
    try {
      const parsed = JSON.parse(token);
      return typeof parsed === 'string' ? parsed : token;
    } catch {
      return token;
    }
  },
  setToken: (token: string) => {
    window.localStorage.setItem(`${storagePrefix}token`, token);
  },
  clearToken: () => {
    window.localStorage.removeItem(`${storagePrefix}token`);
  },
};

export default storage;
