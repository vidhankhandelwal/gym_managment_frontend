import Cookies from "js-cookie";
const expiryTime = 7;
export const setToken = (token: string) =>
  Cookies.set("token", token, { expires: expiryTime, secure: true, sameSite: "strict" });

export const getToken = () => Cookies.get("token");

export const removeToken = () => Cookies.remove("token");


export const setUser = (user: object) =>
  Cookies.set("user", JSON.stringify(user), { expires: expiryTime });

export const getUser = () => {
  const u = Cookies.get("user");
  return u ? JSON.parse(u) : null;
};

export const removeUser = () => Cookies.remove("user");

export const logout = () => {
  removeToken();
  removeUser();
};
