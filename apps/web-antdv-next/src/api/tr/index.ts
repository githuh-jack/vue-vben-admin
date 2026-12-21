import { baseRequestClient, requestClient } from '#/api/request';

/** 培训系统(tr)接口：独立用户体系，登录走 /tr/auth/login */
export namespace TrApi {
  export interface LoginResult {
    accessToken: string;
    id: number;
    username: string;
    realName: string;
    role: string;
    roles: string[];
    homePath: string;
  }

  export interface UserInfo {
    [key: string]: any;
    userId: number;
    id?: number;
    username: string;
    realName: string;
    role?: string;
    roles: string[];
    sysUser?: boolean;
  }

  export interface Course {
    [key: string]: any;
    id?: number;
    name?: string;
    category?: string;
    totalLessons?: number;
    price?: number;
    description?: string;
    status?: number;
    validDays?: number;
  }

  export interface Clazz {
    [key: string]: any;
    id?: number;
    courseId?: number;
    courseName?: string;
    name?: string;
    teacherId?: number;
    teacherName?: string;
    startDate?: string;
    endDate?: string;
    capacity?: number;
    status?: number;
    enrollCount?: number;
    lessonCount?: number;
  }

  export interface Schedule {
    [key: string]: any;
    id?: number;
    classId?: number;
    className?: string;
    courseName?: string;
    lessonNo?: number;
    startTime?: string;
    endTime?: string;
    room?: string;
    teacherId?: number;
    teacherName?: string;
    status?: number;
  }

  export interface Enroll {
    [key: string]: any;
    id?: number;
    classId?: number;
    className?: string;
    courseId?: number;
    courseName?: string;
    studentId?: number;
    studentName?: string;
    orderId?: number;
    orderNo?: string;
    totalLessons?: number;
    usedLessons?: number;
    remainLessons?: number;
    status?: number;
  }

  export interface Order {
    [key: string]: any;
    id?: number;
    orderNo?: string;
    studentId?: number;
    studentName?: string;
    classId?: number;
    className?: string;
    courseId?: number;
    courseName?: string;
    amount?: number;
    payStatus?: number;
    payType?: string;
    payTime?: string;
    refundAmount?: number;
    remark?: string;
  }

  export interface LessonLog {
    [key: string]: any;
    id?: number;
    enrollId?: number;
    studentId?: number;
    studentName?: string;
    classId?: number;
    className?: string;
    lessonId?: number;
    lessonNo?: number;
    changeType?: number;
    delta?: number;
    balanceAfter?: number;
    requestNo?: string;
    remark?: string;
  }

  export interface User {
    [key: string]: any;
    id?: number;
    username?: string;
    password?: string;
    realName?: string;
    role?: string;
    phone?: string;
    status?: number;
  }
}

export function trLoginApi(data: { username: string; password: string }) {
  return requestClient.post<TrApi.LoginResult>('/tr/auth/login', data);
}

export function trMeApi() {
  return requestClient.get<TrApi.UserInfo>('/tr/auth/me');
}

export function trLogoutApi() {
  return baseRequestClient.post('/tr/auth/logout');
}

export function changeTrPassword(data: {
  newPassword: string;
  oldPassword: string;
}) {
  return requestClient.post('/tr/auth/password', data);
}

// ===== 课程 =====
export function getTrCoursePage(params: any) {
  return requestClient.get('/tr/course/page', { params });
}

export function getTrCourseList(params?: { status?: number }) {
  return requestClient.get<TrApi.Course[]>('/tr/course/list', { params });
}

export function saveTrCourse(data: TrApi.Course) {
  return requestClient.post('/tr/course', data);
}

export function editTrCourse(data: TrApi.Course) {
  return requestClient.post('/tr/course/edit', data);
}

export function removeTrCourse(id: number) {
  return requestClient.post(`/tr/course/remove/${id}`);
}

// ===== 班级 / 排课 =====
export function getTrClassPage(params: any) {
  return requestClient.get('/tr/class/page', { params });
}

export function getTrClassList(params?: { status?: number }) {
  return requestClient.get<TrApi.Clazz[]>('/tr/class/list', { params });
}

export function saveTrClass(data: TrApi.Clazz) {
  return requestClient.post('/tr/class', data);
}

export function editTrClass(data: TrApi.Clazz) {
  return requestClient.post('/tr/class/edit', data);
}

export function removeTrClass(id: number) {
  return requestClient.post(`/tr/class/remove/${id}`);
}

export function getTrSchedulePage(params: any) {
  return requestClient.get('/tr/schedule/page', { params });
}

export function getTrScheduleList(params?: { classId?: number }) {
  return requestClient.get<TrApi.Schedule[]>('/tr/schedule/list', { params });
}

export function saveTrSchedule(data: TrApi.Schedule) {
  return requestClient.post('/tr/schedule', data);
}

export function editTrSchedule(data: TrApi.Schedule) {
  return requestClient.post('/tr/schedule/edit', data);
}

export function cancelTrSchedule(id: number) {
  return requestClient.post(`/tr/schedule/cancel/${id}`);
}

export function removeTrSchedule(id: number) {
  return requestClient.post(`/tr/schedule/remove/${id}`);
}

export function batchTrSchedule(data: {
  classId: number;
  count: number;
  endTime?: string;
  intervalDays?: number;
  room?: string;
  startTime: string;
  teacherId?: number;
}) {
  return requestClient.post('/tr/schedule/batch', data);
}

// ===== 报名 / 收费 =====
export function getTrEnrollPage(params: any) {
  return requestClient.get('/tr/enroll/page', { params });
}

export function enrollTrStudent(data: {
  classId: number;
  studentId: number;
  totalLessons?: number;
  amount?: number;
  remark?: string;
}) {
  return requestClient.post('/tr/enroll/save', data);
}

export function pauseTrEnroll(id: number) {
  return requestClient.post(`/tr/enroll/pause/${id}`);
}

/** 续费：同一班级追加课包并累加课时 */
export function renewTrEnroll(data: {
  enrollId: number;
  totalLessons?: number;
  amount?: number;
  remark?: string;
}) {
  return requestClient.post('/tr/enroll/renew', data);
}

export function resumeTrEnroll(id: number) {
  return requestClient.post(`/tr/enroll/resume/${id}`);
}

export function getTrMyEnrolls() {
  return requestClient.get<TrApi.Enroll[]>('/tr/my/enrolls');
}

export function getTrMyOrders() {
  return requestClient.get<TrApi.Order[]>('/tr/my/orders');
}

export function getTrOrderPage(params: any) {
  return requestClient.get('/tr/order/page', { params });
}

export function payTrOrder(id: number, payType: string) {
  return requestClient.post(`/tr/order/pay/${id}`, { payType });
}

export function refundTrOrder(data: { orderId: number; lessons?: number; remark?: string }) {
  return requestClient.post('/tr/order/refund', data);
}

// ===== 消课 / 流水 =====
export function consumeTrLesson(data: {
  attendance?: Array<{ status: number; studentId: number }>;
  scheduleId: number;
  studentIds?: number[];
}) {
  return requestClient.post('/tr/lesson/consume', data);
}

export function getTrAttendance(scheduleId: number) {
  return requestClient.get<any[]>('/tr/lesson/attendance', {
    params: { scheduleId },
  });
}

export function adjustTrLesson(data: { enrollId: number; delta: number; remark?: string }) {
  return requestClient.post('/tr/lesson/adjust', data);
}

export function getTrLessonLogs(params: any) {
  return requestClient.get('/tr/lesson/logs', { params });
}

export function getTrMyLessonLogs() {
  return requestClient.get<TrApi.LessonLog[]>('/tr/lesson/my-logs');
}

// ===== 账号 =====
export function getTrUserPage(params: any) {
  return requestClient.get('/tr/user/page', { params });
}

export function getTrUserList(params?: { role?: string }) {
  return requestClient.get<TrApi.User[]>('/tr/user/list', { params });
}

export function saveTrUser(data: TrApi.User) {
  return requestClient.post('/tr/user', data);
}

export function editTrUser(data: TrApi.User) {
  return requestClient.post('/tr/user/edit', data);
}

export function resetTrUserPwd(id: number, password: string) {
  return requestClient.post(`/tr/user/reset-pwd/${id}`, { password });
}

export function removeTrUser(id: number) {
  return requestClient.post(`/tr/user/remove/${id}`);
}

// ===== 财务报表 =====
export function getTrReportSummary(params: {
  endDate?: string;
  startDate?: string;
}) {
  return requestClient.get<any>('/tr/report/summary', { params });
}

export function exportTrOrders(params: {
  endDate?: string;
  startDate?: string;
}) {
  return requestClient.get('/tr/report/export', {
    params,
    responseType: 'blob',
  } as any);
}
