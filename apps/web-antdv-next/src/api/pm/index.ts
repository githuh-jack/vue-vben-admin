import { baseRequestClient, requestClient } from '#/api/request';

/** 项目管理系统(pm)接口：独立用户体系，登录走 /pm/auth/login */
export namespace PmApi {
  export interface LoginResult {
    accessToken: string;
    id: number;
    username: string;
    realName: string;
    roles: string[];
    homePath: string;
  }

  export interface PmUserInfo {
    [key: string]: any;
    userId: number;
    id?: number;
    username: string;
    realName: string;
    role?: string;
    roles: string[];
    email?: string;
    phone?: string;
    deptName?: string;
    sysUser?: boolean;
  }

  export interface Dept {
    [key: string]: any;
    id?: number;
    parentId?: number;
    deptName?: string;
    leader?: string;
    sort?: number;
    status?: number;
  }

  export interface User {
    [key: string]: any;
    id?: number;
    username?: string;
    realName?: string;
    deptId?: number;
    deptName?: string;
    /** admin/owner/product/manager/dev/tester */
    role?: string;
    email?: string;
    phone?: string;
    status?: number;
  }

  export interface Program {
    [key: string]: any;
    id?: number;
    name?: string;
    budget?: number;
    planDesc?: string;
    ownerId?: number;
    ownerName?: string;
    status?: number;
    description?: string;
    stakeholderCount?: number;
    projectCount?: number;
  }

  export interface Stakeholder {
    [key: string]: any;
    id?: number;
    programId?: number;
    name?: string;
    /** 干系人角色 */
    stakeholderRole?: string;
    contact?: string;
    remark?: string;
  }

  export interface Product {
    [key: string]: any;
    id?: number;
    name?: string;
    programId?: number;
    programName?: string;
    ownerId?: number;
    ownerName?: string;
    description?: string;
  }

  export interface Module {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    name?: string;
    parentId?: number;
    sort?: number;
  }

  export interface Plan {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    title?: string;
    description?: string;
    startDate?: string;
    endDate?: string;
    /** 1未开始 2进行中 3已结束 */
    status?: number;
  }

  export interface Story {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    moduleId?: number;
    moduleName?: string;
    planId?: number;
    title?: string;
    description?: string;
    /** 1-4 */
    priority?: number;
    /** draft/active/closed */
    status?: string;
    closedReason?: string;
  }

  export interface Release {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    name?: string;
    description?: string;
    /** 0未发布 1已发布 */
    status?: number;
    sys001?: string;
  }

  export interface Project {
    [key: string]: any;
    id?: number;
    name?: string;
    programId?: number;
    programName?: string;
    managerId?: number;
    managerName?: string;
    productIds?: number[];
    budget?: number;
    description?: string;
    startDate?: string;
    endDate?: string;
    status?: number;
    /** research调研/requirement需求整理/develop研发/online上线/ops运维/archive归档 */
    phase?: string;
  }

  export interface Team {
    [key: string]: any;
    id?: number;
    projectId?: number;
    userId?: number;
    userName?: string;
    realName?: string;
    role?: string;
  }

  export interface Task {
    [key: string]: any;
    id?: number;
    projectId?: number;
    projectName?: string;
    storyId?: number;
    storyTitle?: string;
    name?: string;
    /** devel/test/design/docs */
    type?: string;
    assignedTo?: number;
    assignedName?: string;
    /** wait/doing/done/closed */
    status?: string;
    estimateHours?: number;
    description?: string;
    finishedTime?: string;
  }

  export interface Bug {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    projectId?: number;
    projectName?: string;
    title?: string;
    steps?: string;
    /** 1-4 */
    severity?: number;
    /** active/resolved/closed */
    status?: string;
    /** fixed/bydesign/notrepro/duplicate */
    resolution?: string;
    /** 解决说明 */
    resolveRemark?: string;
    /** 转发/领取说明 */
    remark?: string;
    assignedTo?: number;
    assignedName?: string;
    openedByName?: string;
    resolvedByName?: string;
  }

  export interface Case {
    [key: string]: any;
    id?: number;
    productId?: number;
    productName?: string;
    moduleId?: number;
    moduleName?: string;
    title?: string;
    priority?: number;
    steps?: string;
    expected?: string;
    /** none/pass/fail/blocked */
    lastResult?: string;
    executedByName?: string;
    executedTime?: string;
  }

  export interface Commit {
    [key: string]: any;
    id?: number;
    taskId?: number;
    taskName?: string;
    userId?: number;
    userName?: string;
    codeUrl?: string;
    remark?: string;
    sys001?: string;
  }

  export interface FlowDef {
    [key: string]: any;
    id?: number;
    code?: string;
    name?: string;
    /** story/bug */
    bizType?: string;
    description?: string;
    /** 1启用 0停用 */
    status?: number;
    nodeCount?: number;
  }

  export interface FlowNode {
    [key: string]: any;
    id?: number;
    defId?: number;
    nodeKey?: string;
    nodeName?: string;
    /** start/approval/task/end */
    nodeType?: string;
    sort?: number;
    /** admin/owner/product/manager/dev/tester/* */
    handlerRole?: string;
    /** approve,reject,forward,complete(逗号分隔) */
    actions?: string;
    approveTo?: string;
    rejectTo?: string;
    /** 进入节点回写业务状态 */
    bizStatus?: string;
  }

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
    /** running/finished/terminated */
    status?: string;
    createdBy?: number;
    createdByName?: string;
    sys001?: string;
  }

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
    sys001?: string;
  }

  export interface FlowInstanceDetail {
    instance: FlowInstance | null;
    currentNode: FlowNode | null;
    canHandle?: boolean;
    logs: FlowLog[];
  }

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
    realName?: string;
    workDate?: string;
    hours?: number;
    content?: string;
  }

  export interface PmFile {
    [key: string]: any;
    id?: number;
    projectId?: number;
    projectName?: string;
    fileName?: string;
    fileUrl?: string;
    fileCategory?: string;
    remark?: string;
    uploaderId?: number;
    uploaderName?: string;
  }

  export interface WorkloadRow {
    [key: string]: any;
    userId: number;
    realName: string;
    role?: string;
    taskTotal?: number;
    taskDone?: number;
    estimateHours?: number;
    actualHours?: number;
    bugTotal?: number;
    bugResolved?: number;
    bugClosed?: number;
    bugActive?: number;
  }

  export interface BugStat {
    [key: string]: any;
    total?: number;
    active?: number;
    resolved?: number;
    closed?: number;
    fixed?: number;
    bydesign?: number;
    notrepro?: number;
    duplicate?: number;
    users?: {
      userId: number;
      realName: string;
      total: number;
      resolved: number;
      closed: number;
      active: number;
    }[];
  }

  export interface WorkbenchData {
    tasks: Task[];
    bugs: Bug[];
  }

  export interface ProjectOverview {
    [key: string]: any;
    project?: Project;
    taskTotal?: number;
    taskDone?: number;
    bugTotal?: number;
    bugActive?: number;
    fileCount?: number;
    estimateHours?: number;
    actualHours?: number;
  }
}

// ===== 认证 =====
export function pmLoginApi(data: { username: string; password: string }) {
  return requestClient.post<PmApi.LoginResult>('/pm/auth/login', data);
}

export function pmMeApi() {
  return requestClient.get<PmApi.PmUserInfo>('/pm/auth/me');
}

export function pmLogoutApi() {
  return baseRequestClient.post('/pm/auth/logout');
}

// ===== 部门 =====
export function getDeptList() {
  return requestClient.get<PmApi.Dept[]>('/pm/dept/list');
}

export function saveDept(data: PmApi.Dept) {
  return requestClient.post('/pm/dept', data);
}

export function editDept(data: PmApi.Dept) {
  return requestClient.post('/pm/dept/edit', data);
}

export function removeDept(id: number) {
  return requestClient.post(`/pm/dept/remove/${id}`);
}

// ===== PM用户 =====
export function getUserPage(params: {
  page: number;
  limit: number;
  keyword?: string;
  deptId?: number;
  role?: string;
}) {
  return requestClient.get<{ items: PmApi.User[]; total: number }>(
    '/pm/user/page',
    { params },
  );
}

export function getUserList() {
  return requestClient.get<PmApi.User[]>('/pm/user/list');
}

export function saveUser(data: PmApi.User) {
  return requestClient.post('/pm/user', data);
}

export function editUser(data: PmApi.User) {
  return requestClient.post('/pm/user/edit', data);
}

export function resetUserPwd(id: number, password: string) {
  return requestClient.post(`/pm/user/reset-pwd/${id}`, { password });
}

export function removeUser(id: number) {
  return requestClient.post(`/pm/user/remove/${id}`);
}

// ===== 项目集 =====
export function getProgramPage(params: {
  page: number;
  limit: number;
  keyword?: string;
}) {
  return requestClient.get<{ items: PmApi.Program[]; total: number }>(
    '/pm/program/page',
    { params },
  );
}

export function getProgramList() {
  return requestClient.get<PmApi.Program[]>('/pm/program/list');
}

export function saveProgram(data: PmApi.Program) {
  return requestClient.post('/pm/program', data);
}

export function editProgram(data: PmApi.Program) {
  return requestClient.post('/pm/program/edit', data);
}

export function removeProgram(id: number) {
  return requestClient.post(`/pm/program/remove/${id}`);
}

// ===== 干系人 =====
export function getStakeholderList(programId: number) {
  return requestClient.get<PmApi.Stakeholder[]>('/pm/stakeholder/list', {
    params: { programId },
  });
}

export function saveStakeholder(data: PmApi.Stakeholder) {
  return requestClient.post('/pm/stakeholder', data);
}

export function removeStakeholder(id: number) {
  return requestClient.post(`/pm/stakeholder/remove/${id}`);
}

// ===== 产品 =====
export function getProductPage(params: {
  page: number;
  limit: number;
  keyword?: string;
  programId?: number;
}) {
  return requestClient.get<{ items: PmApi.Product[]; total: number }>(
    '/pm/product/page',
    { params },
  );
}

export function getProductList() {
  return requestClient.get<PmApi.Product[]>('/pm/product/list');
}

export function saveProduct(data: PmApi.Product) {
  return requestClient.post('/pm/product', data);
}

export function editProduct(data: PmApi.Product) {
  return requestClient.post('/pm/product/edit', data);
}

export function removeProduct(id: number) {
  return requestClient.post(`/pm/product/remove/${id}`);
}

// ===== 模块 =====
export function getModuleList(productId?: number) {
  return requestClient.get<PmApi.Module[]>('/pm/module/list', {
    params: productId ? { productId } : {},
  });
}

export function saveModule(data: PmApi.Module) {
  return requestClient.post('/pm/module', data);
}

export function editModule(data: PmApi.Module) {
  return requestClient.post('/pm/module/edit', data);
}

export function removeModule(id: number) {
  return requestClient.post(`/pm/module/remove/${id}`);
}

// ===== 计划 =====
export function getPlanList(productId?: number) {
  return requestClient.get<PmApi.Plan[]>('/pm/plan/list', {
    params: productId ? { productId } : {},
  });
}

export function savePlan(data: PmApi.Plan) {
  return requestClient.post('/pm/plan', data);
}

export function editPlan(data: PmApi.Plan) {
  return requestClient.post('/pm/plan/edit', data);
}

export function removePlan(id: number) {
  return requestClient.post(`/pm/plan/remove/${id}`);
}

// ===== 需求 =====
export function getStoryPage(params: {
  page: number;
  limit: number;
  keyword?: string;
  productId?: number;
  moduleId?: number;
  status?: string;
  priority?: number;
}) {
  return requestClient.get<{ items: PmApi.Story[]; total: number }>(
    '/pm/story/page',
    { params },
  );
}

export function getStoryList() {
  return requestClient.get<PmApi.Story[]>('/pm/story/list');
}

export function saveStory(data: PmApi.Story) {
  return requestClient.post('/pm/story', data);
}

export function editStory(data: PmApi.Story) {
  return requestClient.post('/pm/story/edit', data);
}

export function changeStoryStatus(id: number, status: string, closedReason?: string) {
  return requestClient.post(`/pm/story/change-status/${id}`, null, {
    params: { status, closedReason },
  });
}

export function removeStory(id: number) {
  return requestClient.post(`/pm/story/remove/${id}`);
}

// ===== 发布 =====
export function getReleaseList(productId?: number) {
  return requestClient.get<PmApi.Release[]>('/pm/release/list', {
    params: productId ? { productId } : {},
  });
}

export function saveRelease(data: PmApi.Release) {
  return requestClient.post('/pm/release', data);
}

export function editRelease(data: PmApi.Release) {
  return requestClient.post('/pm/release/edit', data);
}

export function removeRelease(id: number) {
  return requestClient.post(`/pm/release/remove/${id}`);
}

// ===== 项目 =====
export function getProjectPage(params: {
  page: number;
  limit: number;
  keyword?: string;
  programId?: number;
}) {
  return requestClient.get<{ items: PmApi.Project[]; total: number }>(
    '/pm/project/page',
    { params },
  );
}

export function getProjectList() {
  return requestClient.get<PmApi.Project[]>('/pm/project/list');
}

export function getProjectDetail(id: number) {
  return requestClient.get<PmApi.Project>(`/pm/project/detail/${id}`);
}

export function saveProject(data: PmApi.Project) {
  return requestClient.post('/pm/project', data);
}

export function editProject(data: PmApi.Project) {
  return requestClient.post('/pm/project/edit', data);
}

export function removeProject(id: number) {
  return requestClient.post(`/pm/project/remove/${id}`);
}

// ===== 项目关联需求 =====
export function linkStory(data: { projectId: number; storyIds: number[] }) {
  return requestClient.post('/pm/project/link-story', data);
}

export function getProjectStoryList(projectId: number) {
  return requestClient.get<PmApi.Story[]>('/pm/project/story-list', {
    params: { projectId },
  });
}

export function unlinkStory(id: number) {
  return requestClient.post(`/pm/project/unlink-story/${id}`);
}

// ===== 团队 =====
export function getTeamList(projectId: number) {
  return requestClient.get<PmApi.Team[]>('/pm/team/list', {
    params: { projectId },
  });
}

export function saveTeam(data: PmApi.Team) {
  return requestClient.post('/pm/team', data);
}

export function removeTeam(id: number) {
  return requestClient.post(`/pm/team/remove/${id}`);
}

// ===== 任务 =====
export function getTaskPage(params: {
  page: number;
  limit: number;
  keyword?: string;
  projectId?: number;
  storyId?: number;
  assignedTo?: number;
  status?: string;
  type?: string;
}) {
  return requestClient.get<{ items: PmApi.Task[]; total: number }>(
    '/pm/task/page',
    { params },
  );
}

export function saveTask(data: PmApi.Task) {
  return requestClient.post('/pm/task', data);
}

export function editTask(data: PmApi.Task) {
  return requestClient.post('/pm/task/edit', data);
}

export function claimTask(id: number) {
  return requestClient.post(`/pm/task/claim/${id}`);
}

export function changeTaskStatus(id: number, status: string) {
  return requestClient.post(`/pm/task/status/${id}`, null, {
    params: { status },
  });
}

export function removeTask(id: number) {
  return requestClient.post(`/pm/task/remove/${id}`);
}

// ===== 用例 =====
export function getCasePage(params: {
  page: number;
  limit: number;
  keyword?: string;
  productId?: number;
  moduleId?: number;
  lastResult?: string;
}) {
  return requestClient.get<{ items: PmApi.Case[]; total: number }>(
    '/pm/case/page',
    { params },
  );
}

export function saveCase(data: PmApi.Case) {
  return requestClient.post('/pm/case', data);
}

export function editCase(data: PmApi.Case) {
  return requestClient.post('/pm/case/edit', data);
}

export function executeCase(id: number, result: string) {
  return requestClient.post(`/pm/case/execute/${id}`, null, {
    params: { result },
  });
}

export function removeCase(id: number) {
  return requestClient.post(`/pm/case/remove/${id}`);
}

// ===== 缺陷 =====
export function getBugPage(params: {
  page: number;
  limit: number;
  keyword?: string;
  productId?: number;
  projectId?: number;
  status?: string;
  severity?: number;
  assignedTo?: number;
}) {
  return requestClient.get<{ items: PmApi.Bug[]; total: number }>(
    '/pm/bug/page',
    { params },
  );
}

export function saveBug(data: PmApi.Bug) {
  return requestClient.post('/pm/bug', data);
}

export function editBug(data: PmApi.Bug) {
  return requestClient.post('/pm/bug/edit', data);
}

export function resolveBug(id: number, resolution: string, remark?: string) {
  return requestClient.post(`/pm/bug/resolve/${id}`, null, {
    params: { resolution, remark },
  });
}

export function claimBug(id: number, remark?: string) {
  return requestClient.post(`/pm/bug/claim/${id}`, null, { params: { remark } });
}

export function forwardBug(id: number, toUserId: number, remark?: string) {
  return requestClient.post(`/pm/bug/forward/${id}`, null, {
    params: { toUserId, remark },
  });
}

export function verifyBug(id: number, pass: boolean) {
  return requestClient.post(`/pm/bug/verify/${id}`, null, {
    params: { pass },
  });
}

export function closeBug(id: number) {
  return requestClient.post(`/pm/bug/close/${id}`);
}

export function removeBug(id: number) {
  return requestClient.post(`/pm/bug/remove/${id}`);
}

// ===== 代码提交 =====
export function getCommitPage(params: {
  page: number;
  limit: number;
  taskId?: number;
  userId?: number;
}) {
  return requestClient.get<{ items: PmApi.Commit[]; total: number }>(
    '/pm/commit/page',
    { params },
  );
}

export function saveCommit(data: PmApi.Commit) {
  return requestClient.post('/pm/commit', data);
}

export function removeCommit(id: number) {
  return requestClient.post(`/pm/commit/remove/${id}`);
}

// ===== 流程定义 =====
export function getFlowDefPage(params: {
  page: number;
  limit: number;
  keyword?: string;
  bizType?: string;
}) {
  return requestClient.get<{ items: PmApi.FlowDef[]; total: number }>(
    '/pm/flow/def/page',
    { params },
  );
}

export function getFlowDefList(bizType?: string) {
  return requestClient.get<PmApi.FlowDef[]>('/pm/flow/def/list', {
    params: bizType ? { bizType } : {},
  });
}

export function saveFlowDef(data: PmApi.FlowDef) {
  return requestClient.post('/pm/flow/def', data);
}

export function editFlowDef(data: PmApi.FlowDef) {
  return requestClient.post('/pm/flow/def/edit', data);
}

export function removeFlowDef(id: number) {
  return requestClient.post(`/pm/flow/def/remove/${id}`);
}

// ===== 流程节点 =====
export function getFlowNodeList(defId: number) {
  return requestClient.get<PmApi.FlowNode[]>('/pm/flow/node/list', {
    params: { defId },
  });
}

export function saveFlowNode(data: PmApi.FlowNode) {
  return requestClient.post('/pm/flow/node', data);
}

export function editFlowNode(data: PmApi.FlowNode) {
  return requestClient.post('/pm/flow/node/edit', data);
}

export function removeFlowNode(id: number) {
  return requestClient.post(`/pm/flow/node/remove/${id}`);
}

// ===== 流程运行 =====
export function startFlow(bizType: string, bizId: number) {
  return requestClient.post('/pm/flow/start', null, {
    params: { bizType, bizId },
  });
}

export function getFlowInstance(bizType: string, bizId: number) {
  return requestClient.get<PmApi.FlowInstanceDetail | null>(
    '/pm/flow/instance',
    { params: { bizType, bizId } },
  );
}

export function flowAct(data: {
  instanceId: number;
  action: string;
  remark?: string;
  forwardTo?: number;
}) {
  return requestClient.post('/pm/flow/act', data);
}

export function getFlowTodo() {
  return requestClient.get<PmApi.FlowInstance[]>('/pm/flow/todo');
}

export function getFlowInstances(params: {
  page: number;
  limit: number;
  bizType?: string;
  status?: string;
}) {
  return requestClient.get<{ items: PmApi.FlowInstance[]; total: number }>(
    '/pm/flow/instances',
    { params },
  );
}

// ===== 工作台 =====
export function getWorkbench(projectId?: number) {
  return requestClient.get<PmApi.WorkbenchData>('/pm/workbench', {
    params: projectId ? { projectId } : {},
  });
}

// ===== 统计 =====
export function getWorkloadStat(projectId?: number) {
  return requestClient.get<PmApi.WorkloadRow[]>('/pm/stat/workload', {
    params: projectId ? { projectId } : {},
  });
}

export function getBugStat(projectId?: number) {
  return requestClient.get<PmApi.BugStat>('/pm/stat/bug', {
    params: projectId ? { projectId } : {},
  });
}

export function getProjectOverview(id: number) {
  return requestClient.get<PmApi.ProjectOverview>(`/pm/project/overview/${id}`);
}

// ===== 工时记录 =====
export function getWorklogPage(params: {
  page: number;
  limit: number;
  projectId?: number;
  userId?: number;
  /** yyyy-MM */
  month?: string;
}) {
  return requestClient.get<{ items: PmApi.Worklog[]; total: number }>(
    '/pm/worklog/page',
    { params },
  );
}

export function saveWorklog(data: PmApi.Worklog) {
  return requestClient.post('/pm/worklog', data);
}

export function removeWorklog(id: number) {
  return requestClient.post(`/pm/worklog/remove/${id}`);
}

export function getWorklogCalendar(
  month: string,
  projectId?: number,
  userId?: number,
) {
  return requestClient.get<{ date: string; hours: number }[]>(
    '/pm/worklog/calendar',
    { params: { month, projectId, userId } },
  );
}

// ===== 项目文件 =====
export function getFilePage(params: {
  page: number;
  limit: number;
  projectId?: number;
  keyword?: string;
  fileCategory?: string;
}) {
  return requestClient.get<{ items: PmApi.PmFile[]; total: number }>(
    '/pm/file/page',
    { params },
  );
}

export function saveFile(data: PmApi.PmFile) {
  return requestClient.post('/pm/file', data);
}

export function removeFile(id: number) {
  return requestClient.post(`/pm/file/remove/${id}`);
}
