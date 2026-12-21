import { baseRequestClient, requestClient } from '#/api/request';

/** 成绩系统(gs)接口：独立用户体系，登录走 /gs/auth/login */
export namespace GsApi {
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
    classId?: number;
    className?: string;
    sysUser?: boolean;
  }

  export interface Clazz {
    [key: string]: any;
    id?: number;
    name?: string;
    gradeYear?: string;
    headTeacherId?: number;
    headTeacherName?: string;
    sort?: number;
    status?: number;
    studentCount?: number;
  }

  export interface Subject {
    [key: string]: any;
    id?: number;
    name?: string;
    code?: string;
    fullScore?: number;
    sort?: number;
    status?: number;
  }

  export interface User {
    [key: string]: any;
    id?: number;
    username?: string;
    password?: string;
    realName?: string;
    role?: string;
    classId?: number;
    className?: string;
    phone?: string;
    status?: number;
  }

  export interface Exam {
    [key: string]: any;
    id?: number;
    name?: string;
    term?: string;
    classId?: number;
    className?: string;
    examDate?: string;
    status?: number;
    scoreCount?: number;
  }

  export interface SheetRow {
    studentId: number;
    studentName: string;
    score?: number | null;
    scoreStatus?: number;
    remark?: string;
  }

  export interface Sheet {
    exam: Exam;
    subject: Subject;
    published: boolean;
    students: SheetRow[];
  }

  export interface MySheet {
    examId: number;
    examName: string;
    term?: string;
    examDate?: string;
    totalScore?: number;
    totalFullScore?: number;
    subjects: Array<{
      subjectId: number;
      subjectName: string;
      score?: number | null;
      scoreStatus?: number;
      fullScore?: number;
      classRank?: number;
    }>;
    totalRank?: number;
    totalStudents?: number;
  }
}

export function gsLoginApi(data: { username: string; password: string }) {
  return requestClient.post<GsApi.LoginResult>('/gs/auth/login', data);
}

export function gsMeApi() {
  return requestClient.get<GsApi.UserInfo>('/gs/auth/me');
}

export function gsLogoutApi() {
  return baseRequestClient.post('/gs/auth/logout');
}

export function changeGsPassword(data: {
  newPassword: string;
  oldPassword: string;
}) {
  return requestClient.post('/gs/auth/password', data);
}

// ===== 班级 =====
export function getGsClassPage(params: any) {
  return requestClient.get('/gs/class/page', { params });
}

export function getGsClassList() {
  return requestClient.get<GsApi.Clazz[]>('/gs/class/list');
}

export function saveGsClass(data: GsApi.Clazz) {
  return requestClient.post('/gs/class', data);
}

export function editGsClass(data: GsApi.Clazz) {
  return requestClient.post('/gs/class/edit', data);
}

export function removeGsClass(id: number) {
  return requestClient.post(`/gs/class/remove/${id}`);
}

// ===== 科目 =====
export function getGsSubjectPage(params: any) {
  return requestClient.get('/gs/subject/page', { params });
}

export function getGsSubjectList() {
  return requestClient.get<GsApi.Subject[]>('/gs/subject/list');
}

export function saveGsSubject(data: GsApi.Subject) {
  return requestClient.post('/gs/subject', data);
}

export function editGsSubject(data: GsApi.Subject) {
  return requestClient.post('/gs/subject/edit', data);
}

export function removeGsSubject(id: number) {
  return requestClient.post(`/gs/subject/remove/${id}`);
}

// ===== 师生账号 =====
export function getGsUserPage(params: any) {
  return requestClient.get('/gs/user/page', { params });
}

export function getGsUserList(params?: { classId?: number; role?: string }) {
  return requestClient.get<GsApi.User[]>('/gs/user/list', { params });
}

export function saveGsUser(data: GsApi.User) {
  return requestClient.post('/gs/user', data);
}

export function editGsUser(data: GsApi.User) {
  return requestClient.post('/gs/user/edit', data);
}

export function resetGsUserPwd(id: number, password: string) {
  return requestClient.post(`/gs/user/reset-pwd/${id}`, { password });
}

export function removeGsUser(id: number) {
  return requestClient.post(`/gs/user/remove/${id}`);
}

// ===== 考试 =====
export function getGsExamPage(params: any) {
  return requestClient.get('/gs/exam/page', { params });
}

export function getGsExamList(params?: { status?: number }) {
  return requestClient.get<GsApi.Exam[]>('/gs/exam/list', { params });
}

export function saveGsExam(data: GsApi.Exam) {
  return requestClient.post('/gs/exam', data);
}

export function editGsExam(data: GsApi.Exam) {
  return requestClient.post('/gs/exam/edit', data);
}

export function publishGsExam(id: number) {
  return requestClient.post(`/gs/exam/publish/${id}`);
}

export function unpublishGsExam(id: number) {
  return requestClient.post(`/gs/exam/unpublish/${id}`);
}

export function removeGsExam(id: number) {
  return requestClient.post(`/gs/exam/remove/${id}`);
}

// ===== 成绩 =====
export function getGsScoreSheet(params: { examId: number; subjectId: number }) {
  return requestClient.get<GsApi.Sheet>('/gs/score/sheet', { params });
}

export function saveGsScores(data: {
  examId: number;
  subjectId: number;
  items: Array<{
    studentId: number;
    score?: number | null;
    scoreStatus?: number;
    remark?: string;
  }>;
}) {
  return requestClient.post('/gs/score/save', data);
}

export function getGsScoreAnalysis(params: { examId: number }) {
  return requestClient.get<any>('/gs/score/analysis', { params });
}

export function exportGsScores(params: { examId: number; subjectId: number }) {
  return requestClient.get('/gs/score/export', {
    params,
    responseType: 'blob',
  } as any);
}

export function importGsScores(data: FormData) {
  return requestClient.post('/gs/score/import', data);
}

export function getGsMyScores(params?: { examId?: number }) {
  return requestClient.get<GsApi.MySheet[]>('/gs/score/my', { params });
}

export function getGsExamScores(examId: number) {
  return requestClient.get<any>(`/gs/score/exam/${examId}`);
}

export function getGsScoreRank(params: { examId: number; subjectId: number }) {
  return requestClient.get<any[]>('/gs/score/rank', { params });
}
