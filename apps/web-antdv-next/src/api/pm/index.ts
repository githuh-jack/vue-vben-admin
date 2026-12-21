import { requestClient } from '#/api/request';

/** 项目管理系统接口 */
export namespace PmApi {
  /** 分页结果 */
  export interface PageResult<T> {
    [key: string]: any;
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    items: T[];
    list: T[];
  }

  /** 部门 */
  export interface Dept {
    [key: string]: any;
    id?: number;
    parentId?: number;
    deptName: string;
    sort?: number;
    leader?: string;
    status?: number;
    children?: Dept[];
  }

  /** 用户 */
  export interface User {
    [key: string]: any;
    id?: number;
    username: string;
    password?: string;
    realName?: string;
    deptId?: number;
    deptName?: string;
    role?: string;
    email?: string;
    phone?: string;
    status?: number;
  }

  /** 任务生命周期记录 */
  export interface TaskLog {
    id?: number;
    taskId?: number;
    action?: string;
    fromUserId?: number;
    fromUserName?: string;
    toUserId?: number;
    toUserName?: string;
    hours?: number;
    remark?: string;
    sys001?: string;
  }

  /** 通用生命周期记录(story/task/case/bug 共用) */
  export type LifecycleLog = TaskLog;

  /** 当前登录身份 */
  export interface Me {
    [key: string]: any;
    /** 登录态id(含200000偏移) */
    userId?: number;
    /** pm_user真实id(平台系统用户无此字段) */
    id?: number;
    username?: string;
    realName?: string;
    role?: string;
    roles?: string[];
    sysUser?: boolean;
    deptName?: string;
  }

  /** 项目集 */
  export interface Program {
    [key: string]: any;
    id?: number;
    name: string;
    description?: string;
    budget?: number;
    planDesc?: string;
    ownerId?: number;
    ownerName?: string;
    startDate?: string;
    endDate?: string;
    status?: number;
  }

  /** 干系人 */
  export interface Stakeholder {
    [key: string]: any;
    id?: number;
    programId?: number;
    name: string;
    stakeholderRole?: string;
    contact?: string;
    remark?: string;
  }

  /** 产品 */
  export interface Product {
    [key: string]: any;
    id?: number;
    name: string;
    programId?: number;
    programName?: string;
    ownerId?: number;
    ownerName?: string;
    description?: string;
    status?: number;
  }

  /** 模块 */
  export interface Module {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    name: string;
    parentId?: number;
    sort?: number;
  }

  /** 计划 */
  export interface Plan {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    title: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    status?: number;
  }

  /** 需求 */
  export interface Story {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    moduleId?: number;
    moduleName?: string;
    planId?: number;
    planTitle?: string;
    title: string;
    description?: string;
    priority?: number;
    /** 预计工时(小时) */
    estimateHours?: number;
    status?: string;
    closedReason?: string;
    /** 关联发布ID */
    releaseId?: number;
    releaseName?: string;
  }

  /** 发布 */
  export interface Release {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    name: string;
    description?: string;
    status?: number;
    /** 发布日期 */
    releaseDate?: string;
    storyCount?: number;
    bugCount?: number;
  }

  /** 项目 */
  export interface Project {
    [key: string]: any;
    id?: number;
    name: string;
    programId?: number;
    programName?: string;
    managerId?: number;
    managerName?: string;
    description?: string;
    budget?: number;
    /** 预计工时(小时) */
    estimateHours?: number;
    startDate?: string;
    endDate?: string;
    status?: number;
    phase?: string;
    productIds?: number[];
  }

  /** 团队成员 */
  export interface Team {
    [key: string]: any;
    id?: number;
    projectId: number;
    userId: number;
    role?: string;
    userName?: string;
    realName?: string;
  }

  /** 任务 */
  export interface Task {
    [key: string]: any;
    id?: number;
    projectId?: number;
    projectName?: string;
    storyId?: number;
    storyTitle?: string;
    name: string;
    type?: string;
    assignedTo?: number;
    assignedToName?: string;
    status?: string;
    estimateHours?: number;
    /** 已登记工时合计(小时) */
    actualHours?: number;
    description?: string;
    openedBy?: number;
    openedByName?: string;
    finishedTime?: string;
  }

  /** 缺陷 */
  export interface Bug {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    projectId?: number;
    title: string;
    steps?: string;
    severity?: number;
    status?: string;
    openedBy?: number;
    openedByName?: string;
    assignedTo?: number;
    assignedToName?: string;
    resolvedBy?: number;
    resolvedByName?: string;
    resolution?: string;
    resolveRemark?: string;
    remark?: string;
    /** 关联需求ID */
    storyId?: number;
    storyTitle?: string;
    /** 关联发布ID */
    releaseId?: number;
    releaseName?: string;
  }

  /** 用例 */
  export interface Case {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    moduleId?: number;
    moduleName?: string;
    title: string;
    priority?: number;
    steps?: string;
    expected?: string;
    lastResult?: string;
    executedBy?: number;
    executedByName?: string;
    executedTime?: string;
    /** 关联需求ID */
    storyId?: number;
    storyTitle?: string;
  }

  /** 代码提交 */
  export interface Commit {
    [key: string]: any;
    id?: number;
    taskId?: number;
    taskName?: string;
    userId?: number;
    userName?: string;
    codeUrl?: string;
    remark?: string;
    commitTime?: string;
  }

  /** 流程定义 */
  export interface FlowDef {
    [key: string]: any;
    id?: number;
    code: string;
    name: string;
    bizType?: string;
    description?: string;
    status?: number;
    nodeCount?: number;
  }

  /** 流程节点 */
  export interface FlowNode {
    [key: string]: any;
    id?: number;
    defId?: number;
    nodeKey: string;
    nodeName: string;
    nodeType?: string;
    sort?: number;
    handlerRole?: string;
    actions?: string;
    approveTo?: string;
    rejectTo?: string;
    bizStatus?: string;
  }

  /** 流程实例 */
  export interface FlowInstance {
    [key: string]: any;
    id?: number;
    defId?: number;
    defName?: string;
    bizType?: string;
    bizId?: number;
    bizTitle?: string;
    currentNode?: string;
    currentNodeName?: string;
    currentNodeActions?: string;
    currentNodeHandlerRole?: string;
    currentAssignee?: number;
    assigneeName?: string;
    status?: string;
    createdBy?: number;
    createdByName?: string;
  }

  /** 流程日志 */
  export interface FlowLog {
    [key: string]: any;
    id?: number;
    instanceId?: number;
    fromNode?: string;
    fromNodeName?: string;
    action?: string;
    operatorId?: number;
    operatorName?: string;
    toNode?: string;
    toNodeName?: string;
    remark?: string;
  }

  /** 流程详情 */
  export interface FlowInstanceDetail {
    instance?: FlowInstance;
    currentNode?: FlowNode;
    canHandle?: boolean;
    logs?: FlowLog[];
  }

  /** 工作台 */
  export interface Workbench {
    tasks: Task[];
    bugs: Bug[];
  }

  /** 首页分析概览 */
  export interface Dashboard {
    [key: string]: any;
    programs: number;
    products: number;
    projects: number;
    users: number;
    files: number;
    commits: number;
    releases: { total: number; published: number };
    stories: { total: number; draft: number; active: number; closed: number };
    tasks: {
      total: number;
      wait: number;
      doing: number;
      done: number;
      closed: number;
      doneRate: number;
    };
    bugs: {
      total: number;
      active: number;
      resolved: number;
      closed: number;
      severities: Array<{ count: number; severity: number }>;
    };
    cases: {
      total: number;
      pass: number;
      fail: number;
      blocked: number;
      none: number;
    };
    worklog: { totalHours: number; monthHours: number };
    worklogTrend: Array<{ date: string; hours: number }>;
    activities: Array<{ content: string; time: string; type: string }>;
    projectProgress: Array<{
      id: number;
      name: string;
      phase?: string;
      status?: number;
      taskTotal: number;
      taskDone: number;
      bugActive: number;
      progress: number;
    }>;
  }

  /** 人员工作量统计 */
  export interface WorkloadRow {
    [key: string]: any;
    userId: number;
    realName: string;
    role?: string;
    taskTotal: number;
    taskDone: number;
    estimateHours: number;
    actualHours: number;
    bugTotal: number;
    bugResolved: number;
    bugClosed: number;
    bugActive: number;
  }

  /** 缺陷统计 */
  export interface BugStat {
    [key: string]: any;
    total: number;
    active: number;
    resolved: number;
    closed: number;
    fixed: number;
    bydesign: number;
    notrepro: number;
    duplicate: number;
    users: Array<{
      userId: number;
      realName: string;
      total: number;
      resolved: number;
      closed: number;
      active: number;
    }>;
  }

  /** 项目概览 */
  export interface ProjectOverview {
    [key: string]: any;
    project: Project;
    taskTotal: number;
    taskDone: number;
    bugTotal: number;
    bugActive: number;
    fileCount: number;
    actualHours: number;
    estimateHours: number;
  }

  /** 项目工作台聚合数据 */
  export interface ProjectWorkbench {
    [key: string]: any;
    project: Project;
    products: Product[];
    modules: Module[];
    plans: Plan[];
    stories: Story[];
    tasks: Task[];
    bugs: Bug[];
    cases: Case[];
    members: Team[];
    worklogs: Worklog[];
    memberHours: Array<{ hours: number; name: string; userId?: number }>;
    taskSchedules: Array<{
      actualHours?: number;
      assignee?: string;
      endDate: string;
      estimateHours?: number;
      id?: number;
      name: string;
      startDate: string;
      status?: string;
    }>;
    stats: Record<string, number>;
    activities: Array<{ content: string; time: string; type: string }>;
  }

  /** 工时记录 */
  export interface Worklog {
    [key: string]: any;
    id?: number;
    projectId?: number;
    projectName?: string;
    taskId?: number;
    taskName?: string;
    storyId?: number;
    storyTitle?: string;
    userId?: number;
    userName?: string;
    realName?: string;
    workDate?: string;
    hours?: number;
    content?: string;
  }

  /** 项目文件 */
  export interface ProjectFile {
    [key: string]: any;
    id?: number;
    projectId?: number;
    projectName?: string;
    fileName: string;
    fileUrl?: string;
    fileCategory?: string;
    remark?: string;
    uploaderId?: number;
    uploaderName?: string;
  }

  /** 日历工时 */
  export interface WorklogCalendarItem {
    date: string;
    hours: number;
  }
}

// ==================== 部门 ====================

export function getPmDeptList() {
  return requestClient.get<PmApi.Dept[]>('/pm/dept/list');
}

export function getPmDeptTree() {
  return requestClient.get<PmApi.Dept[]>('/pm/dept/tree');
}

export function createPmDept(data: PmApi.Dept) {
  return requestClient.post('/pm/dept', data);
}

export function updatePmDept(data: PmApi.Dept) {
  return requestClient.post('/pm/dept/edit', data);
}

export function deletePmDept(id: number) {
  return requestClient.post(`/pm/dept/remove/${id}`);
}

// ==================== 用户 ====================

export function getPmUserPage(params: {
  deptId?: number;
  keyword?: string;
  limit?: number;
  page?: number;
  role?: string;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.User>>('/pm/user/page', {
    params,
  });
}

export function getPmUserList() {
  return requestClient.get<PmApi.User[]>('/pm/user/list');
}

/** 当前登录身份(pm用户返回id/role；平台系统用户sysUser=true) */
export function getPmMe() {
  return requestClient.get<PmApi.Me>('/pm/auth/me');
}

export function createPmUser(data: PmApi.User) {
  return requestClient.post('/pm/user', data);
}

export function updatePmUser(data: PmApi.User) {
  return requestClient.post('/pm/user/edit', data);
}

export function resetPmUserPassword(id: number, password: string) {
  return requestClient.post(`/pm/user/reset-pwd/${id}`, { password });
}

export function deletePmUser(id: number) {
  return requestClient.post(`/pm/user/remove/${id}`);
}

// ==================== 项目集 ====================

export function getPmProgramPage(params: {
  keyword?: string;
  limit?: number;
  page?: number;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.Program>>(
    '/pm/program/page',
    { params },
  );
}

export function getPmProgramList() {
  return requestClient.get<PmApi.Program[]>('/pm/program/list');
}

export function createPmProgram(data: PmApi.Program) {
  return requestClient.post('/pm/program', data);
}

export function updatePmProgram(data: PmApi.Program) {
  return requestClient.post('/pm/program/edit', data);
}

export function deletePmProgram(id: number) {
  return requestClient.post(`/pm/program/remove/${id}`);
}

export function getPmStakeholderList(programId: number) {
  return requestClient.get<PmApi.Stakeholder[]>('/pm/stakeholder/list', {
    params: { programId },
  });
}

export function createPmStakeholder(data: PmApi.Stakeholder) {
  return requestClient.post('/pm/stakeholder', data);
}

export function deletePmStakeholder(id: number) {
  return requestClient.post(`/pm/stakeholder/remove/${id}`);
}

// ==================== 产品 ====================

export function getPmProductPage(params: {
  keyword?: string;
  limit?: number;
  page?: number;
  programId?: number;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.Product>>('/pm/product/page', {
    params,
  });
}

/** 产品详情：模块、计划、需求、发布及缺陷/用例数量 */
export function getPmProductDetail(id: number) {
  return requestClient.get<Record<string, any>>(`/pm/product/${id}`);
}

export function getPmProductList(params?: { programId?: number }) {
  return requestClient.get<PmApi.Product[]>('/pm/product/list', { params });
}

export function createPmProduct(data: PmApi.Product) {
  return requestClient.post('/pm/product', data);
}

export function updatePmProduct(data: PmApi.Product) {
  return requestClient.post('/pm/product/edit', data);
}

export function deletePmProduct(id: number) {
  return requestClient.post(`/pm/product/remove/${id}`);
}

// ==================== 模块 ====================

export function getPmModuleList(productId: number) {
  return requestClient.get<PmApi.Module[]>('/pm/module/list', {
    params: { productId },
  });
}

export function createPmModule(data: PmApi.Module) {
  return requestClient.post('/pm/module', data);
}

export function updatePmModule(data: PmApi.Module) {
  return requestClient.post('/pm/module/edit', data);
}

export function deletePmModule(id: number) {
  return requestClient.post(`/pm/module/remove/${id}`);
}

// ==================== 计划 ====================

export function getPmPlanList(productId: number) {
  return requestClient.get<PmApi.Plan[]>('/pm/plan/list', {
    params: { productId },
  });
}

export function createPmPlan(data: PmApi.Plan) {
  return requestClient.post('/pm/plan', data);
}

export function updatePmPlan(data: PmApi.Plan) {
  return requestClient.post('/pm/plan/edit', data);
}

export function deletePmPlan(id: number) {
  return requestClient.post(`/pm/plan/remove/${id}`);
}

// ==================== 需求 ====================

export function getPmStoryPage(params: {
  keyword?: string;
  limit?: number;
  moduleId?: number;
  page?: number;
  planId?: number;
  priority?: number;
  productId?: number;
  status?: string;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.Story>>('/pm/story/page', {
    params,
  });
}

export function getPmStoryList(params?: {
  productId?: number;
  status?: string;
}) {
  return requestClient.get<PmApi.Story[]>('/pm/story/list', { params });
}

export function createPmStory(data: PmApi.Story) {
  return requestClient.post('/pm/story', data);
}

export function updatePmStory(data: PmApi.Story) {
  return requestClient.post('/pm/story/edit', data);
}

export function changePmStoryStatus(
  id: number,
  data: { closedReason?: string; status: string },
) {
  return requestClient.post(`/pm/story/change-status/${id}`, data);
}

export function deletePmStory(id: number) {
  return requestClient.post(`/pm/story/remove/${id}`);
}

// ==================== 发布 ====================

export function getPmReleaseList(params?: { productId?: number }) {
  return requestClient.get<PmApi.Release[]>('/pm/release/list', { params });
}

export function createPmRelease(data: PmApi.Release) {
  return requestClient.post('/pm/release', data);
}

export function updatePmRelease(data: PmApi.Release) {
  return requestClient.post('/pm/release/edit', data);
}

export function deletePmRelease(id: number) {
  return requestClient.post(`/pm/release/remove/${id}`);
}

// ==================== 项目 ====================

export function getPmProjectPage(params: {
  keyword?: string;
  limit?: number;
  page?: number;
  programId?: number;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.Project>>('/pm/project/page', {
    params,
  });
}

export function getPmProjectList() {
  return requestClient.get<PmApi.Project[]>('/pm/project/list');
}

export function getPmProjectDetail(id: number) {
  return requestClient.get<PmApi.Project>(`/pm/project/detail/${id}`);
}

export function getPmProjectOverview(id: number) {
  return requestClient.get<PmApi.ProjectOverview>(`/pm/project/overview/${id}`);
}

/** 项目工作台聚合数据(基本信息/产品/需求/任务/缺陷/用例/工时/成员/动态) */
export function getPmProjectWorkbench(id: number) {
  return requestClient.get<PmApi.ProjectWorkbench>(
    `/pm/project/workbench/${id}`,
  );
}

export function createPmProject(data: PmApi.Project) {
  return requestClient.post('/pm/project', data);
}

export function updatePmProject(data: PmApi.Project) {
  return requestClient.post('/pm/project/edit', data);
}

export function deletePmProject(id: number) {
  return requestClient.post(`/pm/project/remove/${id}`);
}

export function linkPmProjectStory(projectId: number, storyIds: number[]) {
  return requestClient.post('/pm/project/link-story', { projectId, storyIds });
}

export function getPmProjectStoryList(projectId: number) {
  return requestClient.get<PmApi.Story[]>('/pm/project/story-list', {
    params: { projectId },
  });
}

export function unlinkPmProjectStory(id: number) {
  return requestClient.post(`/pm/project/unlink-story/${id}`);
}

// ==================== 团队 ====================

export function getPmTeamList(projectId: number) {
  return requestClient.get<PmApi.Team[]>('/pm/team/list', {
    params: { projectId },
  });
}

export function createPmTeam(data: PmApi.Team) {
  return requestClient.post('/pm/team', data);
}

export function deletePmTeam(id: number) {
  return requestClient.post(`/pm/team/remove/${id}`);
}

// ==================== 任务 ====================

export function getPmTaskPage(params: {
  assignedTo?: number;
  keyword?: string;
  limit?: number;
  page?: number;
  projectId?: number;
  status?: string;
  storyId?: number;
  type?: string;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.Task>>('/pm/task/page', {
    params,
  });
}

export function createPmTask(data: PmApi.Task) {
  return requestClient.post('/pm/task', data);
}

export function updatePmTask(data: PmApi.Task) {
  return requestClient.post('/pm/task/edit', data);
}

export function claimPmTask(id: number) {
  return requestClient.post(`/pm/task/claim/${id}`);
}

/** 转交任务 */
export function forwardPmTask(id: number, toUserId: number, remark: string) {
  return requestClient.post(`/pm/task/forward/${id}`, undefined, {
    params: { toUserId, remark },
  });
}

/** 任务生命周期记录 */
export function getPmTaskLogs(id: number) {
  return requestClient.get<PmApi.TaskLog[]>(`/pm/task/logs/${id}`);
}

/** 任务工时记录列表 */
export function getPmTaskWorklogs(id: number) {
  return requestClient.get<PmApi.Worklog[]>(`/pm/task/worklogs/${id}`);
}

/** 通用生命周期记录(story/task/case/bug) */
export function getPmLifecycleLogs(
  bizType: 'bug' | 'case' | 'story' | 'task',
  bizId: number,
) {
  return requestClient.get<PmApi.LifecycleLog[]>(
    `/pm/lifecycle/${bizType}/${bizId}`,
  );
}

export function changePmTaskStatus(id: number, status: string) {
  return requestClient.post(`/pm/task/status/${id}`, undefined, {
    params: { status },
  });
}

export function deletePmTask(id: number) {
  return requestClient.post(`/pm/task/remove/${id}`);
}

// ==================== 缺陷 ====================

export function getPmBugPage(params: {
  assignedTo?: number;
  keyword?: string;
  limit?: number;
  page?: number;
  productId?: number;
  projectId?: number;
  severity?: number;
  status?: string;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.Bug>>('/pm/bug/page', {
    params,
  });
}

export function createPmBug(data: PmApi.Bug) {
  return requestClient.post('/pm/bug', data);
}

export function updatePmBug(data: PmApi.Bug) {
  return requestClient.post('/pm/bug/edit', data);
}

export function claimPmBug(id: number, remark?: string) {
  return requestClient.post(`/pm/bug/claim/${id}`, undefined, {
    params: { remark },
  });
}

export function forwardPmBug(id: number, toUserId: number, remark: string) {
  return requestClient.post(`/pm/bug/forward/${id}`, undefined, {
    params: { remark, toUserId },
  });
}

export function resolvePmBug(id: number, resolution: string, remark?: string) {
  return requestClient.post(`/pm/bug/resolve/${id}`, undefined, {
    params: { remark, resolution },
  });
}

export function verifyPmBug(id: number, pass: boolean, remark?: string) {
  return requestClient.post(`/pm/bug/verify/${id}`, undefined, {
    params: { pass, remark: remark || undefined },
  });
}

export function closePmBug(id: number, remark: string) {
  return requestClient.post(`/pm/bug/close/${id}`, undefined, {
    params: { remark },
  });
}

export function deletePmBug(id: number) {
  return requestClient.post(`/pm/bug/remove/${id}`);
}

// ==================== 用例 ====================

export function getPmCasePage(params: {
  keyword?: string;
  lastResult?: string;
  limit?: number;
  moduleId?: number;
  page?: number;
  productId?: number;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.Case>>('/pm/case/page', {
    params,
  });
}

export function createPmCase(data: PmApi.Case) {
  return requestClient.post('/pm/case', data);
}

export function updatePmCase(data: PmApi.Case) {
  return requestClient.post('/pm/case/edit', data);
}

export function executePmCase(id: number, result: string) {
  return requestClient.post(`/pm/case/execute/${id}`, undefined, {
    params: { result },
  });
}

export function deletePmCase(id: number) {
  return requestClient.post(`/pm/case/remove/${id}`);
}

// ==================== 代码提交 ====================

export function getPmCommitPage(params: {
  limit?: number;
  page?: number;
  taskId?: number;
  userId?: number;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.Commit>>('/pm/commit/page', {
    params,
  });
}

export function createPmCommit(data: PmApi.Commit) {
  return requestClient.post('/pm/commit', data);
}

export function deletePmCommit(id: number) {
  return requestClient.post(`/pm/commit/remove/${id}`);
}

// ==================== 流程 ====================

export function getPmFlowDefPage(params: {
  bizType?: string;
  keyword?: string;
  limit?: number;
  page?: number;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.FlowDef>>(
    '/pm/flow/def/page',
    { params },
  );
}

export function getPmFlowDefList(params?: { bizType?: string }) {
  return requestClient.get<PmApi.FlowDef[]>('/pm/flow/def/list', { params });
}

export function createPmFlowDef(data: PmApi.FlowDef) {
  return requestClient.post('/pm/flow/def', data);
}

export function updatePmFlowDef(data: PmApi.FlowDef) {
  return requestClient.post('/pm/flow/def/edit', data);
}

export function deletePmFlowDef(id: number) {
  return requestClient.post(`/pm/flow/def/remove/${id}`);
}

export function getPmFlowNodeList(defId: number) {
  return requestClient.get<PmApi.FlowNode[]>('/pm/flow/node/list', {
    params: { defId },
  });
}

export function createPmFlowNode(data: PmApi.FlowNode) {
  return requestClient.post('/pm/flow/node', data);
}

export function updatePmFlowNode(data: PmApi.FlowNode) {
  return requestClient.post('/pm/flow/node/edit', data);
}

export function deletePmFlowNode(id: number) {
  return requestClient.post(`/pm/flow/node/remove/${id}`);
}

export function startPmFlow(bizType: string, bizId: number) {
  return requestClient.post('/pm/flow/start', undefined, {
    params: { bizId, bizType },
  });
}

export function getPmFlowInstance(bizType: string, bizId: number) {
  return requestClient.get<PmApi.FlowInstanceDetail | null>(
    '/pm/flow/instance',
    { params: { bizId, bizType } },
  );
}

export function actPmFlow(data: {
  action: string;
  forwardTo?: number;
  instanceId: number;
  remark?: string;
}) {
  return requestClient.post('/pm/flow/act', data);
}

export function getPmFlowTodo() {
  return requestClient.get<PmApi.FlowInstance[]>('/pm/flow/todo');
}

export function getPmFlowInstancePage(params: {
  bizType?: string;
  limit?: number;
  page?: number;
  status?: string;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.FlowInstance>>(
    '/pm/flow/instances',
    { params },
  );
}

// ==================== 工作台/统计/工时/文件 ====================

export function getPmWorkbench(params?: { projectId?: number }) {
  return requestClient.get<PmApi.Workbench>('/pm/workbench', { params });
}

export function getPmDashboard() {
  return requestClient.get<PmApi.Dashboard>('/pm/stat/dashboard');
}

export function getPmWorkloadStat(params?: { projectId?: number }) {
  return requestClient.get<PmApi.WorkloadRow[]>('/pm/stat/workload', {
    params,
  });
}

export function getPmBugStat(params?: { projectId?: number }) {
  return requestClient.get<PmApi.BugStat>('/pm/stat/bug', { params });
}

export function getPmWorklogPage(params: {
  limit?: number;
  month?: string;
  page?: number;
  projectId?: number;
  userId?: number;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.Worklog>>(
    '/pm/worklog/page',
    { params },
  );
}

export function createPmWorklog(data: PmApi.Worklog) {
  return requestClient.post('/pm/worklog', data);
}

export function deletePmWorklog(id: number) {
  return requestClient.post(`/pm/worklog/remove/${id}`);
}

export function getPmWorklogCalendar(params: {
  month: string;
  projectId?: number;
  userId?: number;
}) {
  return requestClient.get<PmApi.WorklogCalendarItem[]>(
    '/pm/worklog/calendar',
    { params },
  );
}

export function getPmFilePage(params: {
  fileCategory?: string;
  keyword?: string;
  limit?: number;
  page?: number;
  projectId?: number;
}) {
  return requestClient.get<PmApi.PageResult<PmApi.ProjectFile>>(
    '/pm/file/page',
    { params },
  );
}

export function createPmFile(data: PmApi.ProjectFile) {
  return requestClient.post('/pm/file', data);
}

export function deletePmFile(id: number) {
  return requestClient.post(`/pm/file/remove/${id}`);
}
