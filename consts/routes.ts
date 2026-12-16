export const routes = {
  home: "/",
  login: "/login",
  townSquare: "/town-square",
  factoryShop: "/factory-shop",
  homeOffice: "/home-office",
  admin: "/admin",
  teacher: "/teacher",
  customer: (customerId: string, source?: "home-office") =>
    `/town-square/${customerId}${source ? `?from=${source}` : ""}`,
  school: (schoolCode: string) => `/admin/schools/${schoolCode}`,
} as const;

export const apiRoutes = {
  auth: {
    login: "/api/auth/login",
    logout: "/api/auth/logout",
    session: "/api/auth/session",
  },
  student: {
    appearance: "/api/student/appearance",
    avatar: "/api/student/avatar",
    intro: "/api/student/intro",
    shop: "/api/student/shop",
  },
  admin: {
    schools: "/api/admin/schools",
  },
  teacher: {
    school: "/api/teacher/school",
  },
  productTips: {
    next: "/api/product-tips/next",
  },
  userStory: (customerId: string) => `/api/user-story/${customerId}`,
  conversations: {
    customer: (customerId: string) => `/api/conversations/${customerId}`,
    codeVersions: (customerId: string) =>
      `/api/conversations/${customerId}/code-versions`,
  },
} as const;
