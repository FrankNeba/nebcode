import api from '@/lib/api';

export const authService = {
  register: (d: any) => api.post('/auth/register/', d),
  verifyEmail: (token: string, device_id?: string) => api.post('/auth/verify-email/', { token, ...(device_id ? { device_id } : {}) }),
  resendVerification: (email: string) => api.post('/auth/resend-verification/', { email }),
  forgotPassword: (email: string) => api.post('/auth/forgot-password/', { email }),
  resetPassword: (d: any) => api.post('/auth/reset-password/', d),
  changePassword: (d: any) => api.post('/auth/change-password/', d),
  updateProfile: (d: any) => api.patch('/auth/profile/', d),
  getProfile: () => api.get('/auth/profile/'),
  getAdminUsers: () => api.get('/auth/admin/'),
  createAdminUser: (data: any) => api.post('/auth/admin/', data),
  updateAdminUser: (id: string, data: any) => api.patch(`/auth/admin/${id}/`, data),
  deleteAdminUser: (id: string) => api.delete(`/auth/admin/${id}/`),
  verifyDeviceOtp: (device_id: string, otp: string) => api.post('/auth/verify-device/', { device_id, otp }),
  googleAuth: (d: { token?: string; access_token?: string; device_id?: string; otp?: string }) => api.post('/auth/google-auth/', d),
  claimReferral: (referral_code: string) => api.post('/auth/claim-referral/', { referral_code }),
  withdrawReferral: (momo_number: string, momo_name: string) => api.post('/auth/withdraw/', { momo_number, momo_name }),
  getReferralStats: () => api.get('/auth/referral-stats/'),
  getAdminWithdrawals: () => api.get('/auth/admin/withdrawals/'),
  updateAdminWithdrawal: (id: string, data: { status: 'confirmed' | 'rejected' }) => api.patch(`/auth/admin/withdrawals/${id}/`, data),
  getNotifications: () => api.get('/auth/notifications/'),
  markNotificationRead: (id: string) => api.post(`/auth/notifications/${id}/read/`),
  getUserLearningActivity: (userId: string) => api.get(`/auth/admin/${userId}/learning-activity/`),
  activityHeartbeat: (data: { area: string; seconds: number; action?: string }) =>
    api.post('/auth/activity/heartbeat/', data),
  getPerformance: () => api.get('/auth/performance/'),
  getAdminPlatformAnalytics: () => api.get('/auth/admin/platform-analytics/'),
  getTimetable: () => api.get('/auth/timetable/'),
  createTimetableEntry: (data: { day_of_week: number; study_time: string; title: string; area?: string }) =>
    api.post('/auth/timetable/', data),
  updateTimetableEntry: (id: string, data: { is_active?: boolean; title?: string }) =>
    api.patch(`/auth/timetable/${id}/`, data),
  deleteTimetableEntry: (id: string) => api.delete(`/auth/timetable/${id}/`),
};


export const courseService = {
  getCourses: (params?: { category?: string }) => api.get('/courses/', { params }),
  getCourse: (id: string) => api.get(`/courses/${id}/`),
  getLesson: (id: string) => api.get(`/courses/lessons/${id}/`),
  submitExam: (id: string, answers: number[]) => api.post(`/courses/exams/${id}/submit/`, { answers }),
  downloadCertificate: (courseId: string) => api.get(`/courses/${courseId}/certificate/`, { responseType: 'blob' }),
  importCourse: (data: any) => api.post('/courses/import/', data),
  getAdminCourses: () => api.get('/courses/admin/'),
  createAdminCourse: (data: any) => api.post('/courses/admin/', data),
  updateAdminCourse: (id: string, data: any) => api.patch(`/courses/admin/${id}/`, data),
  deleteAdminCourse: (id: string) => api.delete(`/courses/admin/${id}/`),
  exportAdminCourseJson: (id: string) => api.get(`/courses/admin/${id}/export-json/`),
  updateAdminCourseJson: (id: string, data: any) => api.post(`/courses/admin/${id}/update-json/`, data),
  importModuleJson: (courseId: string, data: any) => api.post(`/courses/admin/${courseId}/import-module/`, data),
  reorderModules: (courseId: string, order: string[]) => api.post(`/courses/admin/${courseId}/reorder-modules/`, { order }),
  importLessonJson: (moduleId: string, data: any) => api.post(`/courses/admin/modules/${moduleId}/import-lesson/`, data),
  reorderLessons: (moduleId: string, order: string[]) => api.post(`/courses/admin/modules/${moduleId}/reorder-lessons/`, { order }),
  // Modules CRUD
  createAdminModule: (data: any) => api.post('/courses/admin/modules/', data),
  updateAdminModule: (id: string, data: any) => api.patch(`/courses/admin/modules/${id}/`, data),
  deleteAdminModule: (id: string) => api.delete(`/courses/admin/modules/${id}/`),
  // Lessons CRUD
  createAdminLesson: (data: any) => api.post('/courses/admin/lessons/', data),
  updateAdminLesson: (id: string, data: any) => api.patch(`/courses/admin/lessons/${id}/`, data),
  deleteAdminLesson: (id: string) => api.delete(`/courses/admin/lessons/${id}/`),
  // Sections CRUD
  createAdminSection: (data: any) => api.post('/courses/admin/sections/', data),
  updateAdminSection: (id: string, data: any) => api.patch(`/courses/admin/sections/${id}/`, data),
  deleteAdminSection: (id: string) => api.delete(`/courses/admin/sections/${id}/`),
  enroll: (id: string) => api.post(`/courses/${id}/enroll/`),
};

export const executionService = {
  runC: (code: string, extra_files?: Record<string, string>) =>
    api.post('/execute/c/', { code, extra_files }),
  saveCode: (d: any) => api.post('/code-sessions/save/', d),
  getCode: (p: any) => api.get('/code-sessions/get/', { params: p }),
};

export const fileService = {
  listFiles: (lesson_id?: string) => api.get('/code-sessions/files/', { params: lesson_id ? { lesson_id } : {} }),
  createNode: (d: any) => api.post('/code-sessions/files/create/', d),
  updateNode: (id: string, d: any) => api.put(`/code-sessions/files/${id}/`, d),
  deleteNode: (id: string) => api.delete(`/code-sessions/files/${id}/`),
};

export const paymentService = {
  initiate: (course_id: string, phone_number: string, gateway?: string) =>
    api.post('/payments/initiate/', { course_id, phone_number, gateway }),
  getMyPurchases: () => api.get('/payments/my-purchases/'),
  getSubscriptionPrice: () => api.get('/payments/subscription/price/'),
  initiateSubscription: (phone: string, gateway: string, plan_type: 'monthly' | 'yearly' = 'yearly') =>
    api.post('/payments/subscription/initiate/', { phone, gateway, plan_type }),
  getSubscriptionStatus: () => api.get('/payments/subscription/status/'),
  checkLabAccess: () => api.post('/payments/lab-access/check/'),
  labChat: (data: {
    lab_type: 'mysql' | 'excel' | 'web' | 'access' | 'editor';
    message: string;
    context?: string;
    history?: { role: string; content: string }[];
  }) => api.post('/payments/lab-chat/', data),
  getCoinBalance: () => api.get('/payments/coins/balance/'),
  initiateCoinPurchase: (phone_number: string, gateway: string = 'CM_MTNMOMO') =>
    api.post('/payments/coins/initiate/', { phone_number, gateway }),
  // Access codes
  generateAccessCode: (coins: number = 2500) => api.post('/payments/access-codes/generate/', { coins }),
  listAccessCodes: () => api.get('/payments/access-codes/'),
  deleteAccessCode: (id: string) => api.delete(`/payments/access-codes/${id}/delete/`),
  redeemAccessCode: (code: string) => api.post('/payments/access-codes/redeem/', { code }),
};

export const progressService = {
  markComplete: (lesson_id: string) => api.post(`/progress/lessons/${lesson_id}/complete/`),
  getCourseProgress: (course_id: string) => api.get(`/progress/courses/${course_id}/`),
  getMyProgress: () => api.get('/progress/mine/'),
};

export const mysqlLabService = {
  startSession: () => api.post('/mysql_lab/start/'),
  resetSession: () => api.post('/mysql_lab/reset/'),
  status: () => api.get('/mysql_lab/status/'),
};

export const mcqService = {
  // Student / Public
  getPapers: (params?: { year?: number | string; search?: string }) => api.get('/mcq/papers/', { params }),
  getPaper: (id: string) => api.get(`/mcq/papers/${id}/`),
  takePaper: (id: string) => api.get(`/mcq/papers/${id}/take/`),
  submitPaper: (
    id: string,
    payload: {
      answers: Record<string, number | null>;
      time_taken_seconds: number;
      auto_submitted?: boolean;
      submission_reason?: string;
    }
  ) => api.post(`/mcq/papers/${id}/submit/`, payload),
  getAttempt: (attemptId: string) => api.get(`/mcq/attempts/${attemptId}/`),
  getMyAttempts: () => api.get('/mcq/my-attempts/'),

  // Admin
  getAdminPapers: () => api.get('/mcq/admin/papers/'),
  createAdminPaper: (data: any) => api.post('/mcq/admin/papers/', data),
  importAdminPaper: (data: any) => api.post('/mcq/admin/import/', data),
  getAdminPaperDetail: (id: string) => api.get(`/mcq/admin/papers/${id}/`),
  updateAdminPaper: (id: string, data: any) => api.patch(`/mcq/admin/papers/${id}/`, data),
  deleteAdminPaper: (id: string) => api.delete(`/mcq/admin/papers/${id}/`),
  exportAdminPaperJson: (id: string) => api.get(`/mcq/admin/papers/${id}/export-json/`),
  updateAdminPaperJson: (id: string, data: any) => api.post(`/mcq/admin/papers/${id}/update-json/`, data),
  createAdminQuestion: (paperId: string, data: any) => api.post(`/mcq/admin/papers/${paperId}/questions/`, data),
  updateAdminQuestion: (questionId: string, data: any) => api.patch(`/mcq/admin/questions/${questionId}/`, data),
  deleteAdminQuestion: (questionId: string) => api.delete(`/mcq/admin/questions/${questionId}/`),
};


export const ambassadorService = {
  getCurrentApplicationPeriod: () => api.get('/ambassadors/application-periods/current/'),
  submitApplication: (data: {
    full_name: string;
    school: string;
    phone_number: string;
    whatsapp_contact: string;
    current_level: string;
    reason: string;
  }) => api.post('/ambassadors/applications/', data),
  getMyApplication: () => api.get('/ambassadors/applications/me/'),
  getMyAmbassadorProfile: () => api.get('/ambassadors/me/'),

  // Admin
  getAdminApplicationPeriods: () => api.get('/admin/ambassadors/application-periods/'),
  createAdminApplicationPeriod: (data: any) => api.post('/admin/ambassadors/application-periods/', data),
  updateAdminApplicationPeriod: (id: number | string, data: any) =>
    api.patch(`/admin/ambassadors/application-periods/${id}/`, data),
  getAdminApplications: (params?: { status?: string; year?: number | string; search?: string }) =>
    api.get('/admin/ambassadors/applications/', { params }),
  getAdminApplicationDetail: (id: number | string) => api.get(`/admin/ambassadors/applications/${id}/`),
  approveAdminApplication: (id: number | string) => api.post(`/admin/ambassadors/applications/${id}/approve/`),
  rejectAdminApplication: (id: number | string) => api.post(`/admin/ambassadors/applications/${id}/reject/`),
  scheduleInterviewAdminApplication: (id: number | string, data: { meet_link: string; interview_time: string; notes?: string }) =>
    api.post(`/admin/ambassadors/applications/${id}/schedule-interview/`, data),
  getAdminAmbassadors: () => api.get('/admin/ambassadors/'),
  getAdminAmbassadorDetail: (id: number | string) => api.get(`/admin/ambassadors/${id}/`),
};

export const paper2Service = {
  // Public / Student
  getPapers: (params?: { year?: number | string; subject?: string; search?: string }) =>
    api.get('/paper2/papers/', { params }),
  getPaper: (id: string) => api.get(`/paper2/papers/${id}/`),
  getTopics: (params?: { subject?: string }) => api.get('/paper2/topics/', { params }),
  getAccessStatus: () => api.get('/paper2/access-status/'),
  search: (params: { q?: string; topic?: string; subject?: string; year?: string }) =>
    api.get('/paper2/search/', { params }),
  submitSubQuestion: (subQuestionId: string, formData: FormData) =>
    api.post(`/paper2/subquestions/${subQuestionId}/submit/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  submitFollowup: (submissionId: string, question: string) =>
    api.post(`/paper2/submissions/${submissionId}/followup/`, { question }),
  getMySubmissions: () => api.get('/paper2/my-submissions/'),

  // Payment (1,000 XAF Paper 2 Pass)
  initiatePayment: (phone: string, gateway: 'CM_MTN' | 'CM_ORANGE') =>
    api.post('/paper2/payment/initiate/', { phone, gateway }),
  getPaymentStatus: (transactionId: string) =>
    api.get(`/paper2/payment/status/${transactionId}/`),

  // Admin
  getAdminPapers: () => api.get('/paper2/admin/papers/'),
  createAdminPaper: (data: any) => api.post('/paper2/admin/papers/', data),
  getAdminPaperDetail: (id: string) => api.get(`/paper2/admin/papers/${id}/`),
  updateAdminPaper: (id: string, data: any) => api.patch(`/paper2/admin/papers/${id}/`, data),
  deleteAdminPaper: (id: string) => api.delete(`/paper2/admin/papers/${id}/`),
  importAdminPaper: (data: any) => api.post('/paper2/admin/import/', data),
  extractAdminPdf: (formData: FormData) =>
    api.post('/paper2/admin/extract-pdf/', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 180000,
    }),
  createAdminQuestion: (paperId: string, data: any) =>
    api.post(`/paper2/admin/papers/${paperId}/questions/`, data),
  updateAdminQuestion: (questionId: string, data: any) =>
    api.patch(`/paper2/admin/questions/${questionId}/`, data),
  deleteAdminQuestion: (questionId: string) =>
    api.delete(`/paper2/admin/questions/${questionId}/`),
  rebuildEmbeddings: (only_missing = true) =>
    api.post('/paper2/admin/embeddings/rebuild/', { only_missing }),
};

export const paper3Service = {
  getPapers: (params?: { year?: number | string; subject?: string }) =>
    api.get('/paper3/papers/', { params }),
  getPaper: (id: string) => api.get(`/paper3/papers/${id}/`),
  runMysql: (paperId: string, sql: string) =>
    api.post(`/paper3/papers/${paperId}/mysql-run/`, { sql }),
  resetMysql: (paperId: string) =>
    api.post(`/paper3/papers/${paperId}/mysql-reset/`),
  submitSubTask: (subTaskId: string, formData: FormData) =>
    api.post(`/paper3/subtasks/${subTaskId}/submit/`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  submitFollowup: (submissionId: string, question: string) =>
    api.post(`/paper3/submissions/${submissionId}/followup/`, { question }),
};

