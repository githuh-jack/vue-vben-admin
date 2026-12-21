/** 项目管理系统公共常量与工具 */

export const PM_ROLE_OPTIONS = [
  { label: '管理员', value: 'admin' },
  { label: '项目总监', value: 'owner' },
  { label: '产品经理', value: 'product' },
  { label: '项目经理', value: 'manager' },
  { label: '研发', value: 'dev' },
  { label: '测试', value: 'tester' },
];

export const PM_ROLE_LABELS: Record<string, string> = {
  admin: '管理员',
  owner: '项目总监',
  product: '产品经理',
  manager: '项目经理',
  dev: '研发',
  tester: '测试',
};

export const ENABLE_STATUS_OPTIONS = [
  { label: '启用', value: 1 },
  { label: '停用', value: 0 },
];

export const PRIORITY_OPTIONS = [
  { label: '低', value: 1 },
  { label: '中', value: 2 },
  { label: '高', value: 3 },
  { label: '紧急', value: 4 },
];

export const PRIORITY_LABELS: Record<number, string> = {
  1: '低',
  2: '中',
  3: '高',
  4: '紧急',
};

export const STORY_STATUS_OPTIONS = [
  { label: '草稿', value: 'draft' },
  { label: '激活', value: 'active' },
  { label: '已关闭', value: 'closed' },
];

export const STORY_STATUS_LABELS: Record<string, string> = {
  draft: '草稿',
  active: '激活',
  closed: '已关闭',
};

export const PLAN_STATUS_OPTIONS = [
  { label: '未开始', value: 0 },
  { label: '进行中', value: 1 },
  { label: '已完成', value: 2 },
];

export const PLAN_STATUS_LABELS: Record<number, string> = {
  0: '未开始',
  1: '进行中',
  2: '已完成',
};

export const RELEASE_STATUS_OPTIONS = [
  { label: '未发布', value: 0 },
  { label: '已发布', value: 1 },
];

export const RELEASE_STATUS_LABELS: Record<number, string> = {
  0: '未发布',
  1: '已发布',
};

export const PROJECT_PHASE_OPTIONS = [
  { label: '调研', value: 'research' },
  { label: '需求整理', value: 'requirement' },
  { label: '研发', value: 'develop' },
  { label: '上线', value: 'online' },
  { label: '运维', value: 'ops' },
  { label: '归档', value: 'archive' },
];

export const PROJECT_PHASE_LABELS: Record<string, string> = {
  research: '调研',
  requirement: '需求整理',
  develop: '研发',
  online: '上线',
  ops: '运维',
  archive: '归档',
};

export const TASK_TYPE_OPTIONS = [
  { label: '开发', value: 'devel' },
  { label: '测试', value: 'test' },
  { label: '设计', value: 'design' },
  { label: '其他', value: 'other' },
];

export const TASK_TYPE_LABELS: Record<string, string> = {
  devel: '开发',
  test: '测试',
  design: '设计',
  other: '其他',
};

export const TASK_STATUS_OPTIONS = [
  { label: '未开始', value: 'wait' },
  { label: '进行中', value: 'doing' },
  { label: '已完成', value: 'done' },
  { label: '已关闭', value: 'closed' },
];

export const TASK_STATUS_LABELS: Record<string, string> = {
  wait: '未开始',
  doing: '进行中',
  done: '已完成',
  closed: '已关闭',
};

export const BUG_STATUS_OPTIONS = [
  { label: '激活', value: 'active' },
  { label: '已解决', value: 'resolved' },
  { label: '已关闭', value: 'closed' },
];

export const BUG_STATUS_LABELS: Record<string, string> = {
  active: '激活',
  resolved: '已解决',
  closed: '已关闭',
};

export const BUG_SEVERITY_OPTIONS = [
  { label: '1 轻微', value: 1 },
  { label: '2 一般', value: 2 },
  { label: '3 严重', value: 3 },
  { label: '4 致命', value: 4 },
];

export const BUG_SEVERITY_LABELS: Record<number, string> = {
  1: '轻微',
  2: '一般',
  3: '严重',
  4: '致命',
};

export const RESOLUTION_OPTIONS = [
  { label: '已修复', value: 'fixed' },
  { label: '设计如此', value: 'bydesign' },
  { label: '无法重现', value: 'notrepro' },
  { label: '重复缺陷', value: 'duplicate' },
];

export const RESOLUTION_LABELS: Record<string, string> = {
  fixed: '已修复',
  bydesign: '设计如此',
  notrepro: '无法重现',
  duplicate: '重复缺陷',
};

export const CASE_RESULT_OPTIONS = [
  { label: '通过', value: 'pass' },
  { label: '失败', value: 'fail' },
  { label: '阻塞', value: 'blocked' },
];

export const CASE_RESULT_LABELS: Record<string, string> = {
  none: '未执行',
  pass: '通过',
  fail: '失败',
  blocked: '阻塞',
};

export const FLOW_BIZ_TYPE_OPTIONS = [
  { label: '需求', value: 'story' },
  { label: '缺陷', value: 'bug' },
];

export const FLOW_BIZ_TYPE_LABELS: Record<string, string> = {
  story: '需求',
  bug: '缺陷',
};

export const FLOW_NODE_TYPE_OPTIONS = [
  { label: '开始', value: 'start' },
  { label: '审批', value: 'approval' },
  { label: '任务', value: 'task' },
  { label: '结束', value: 'end' },
];

export const FLOW_NODE_TYPE_LABELS: Record<string, string> = {
  start: '开始',
  approval: '审批',
  task: '任务',
  end: '结束',
};

export const FLOW_ACTION_LABELS: Record<string, string> = {
  start: '发起',
  approve: '同意',
  reject: '拒绝',
  forward: '转发',
  complete: '完成',
  auto: '自动',
};

export const FLOW_INSTANCE_STATUS_OPTIONS = [
  { label: '进行中', value: 'running' },
  { label: '已完成', value: 'finished' },
  { label: '已终止', value: 'terminated' },
];

export const FLOW_INSTANCE_STATUS_LABELS: Record<string, string> = {
  running: '进行中',
  finished: '已完成',
  terminated: '已终止',
};

export const FILE_CATEGORY_OPTIONS = [
  { label: '需求文档', value: 'requirement' },
  { label: '设计文档', value: 'design' },
  { label: '测试文档', value: 'test' },
  { label: '其他', value: 'other' },
];

export const FILE_CATEGORY_LABELS: Record<string, string> = {
  requirement: '需求文档',
  design: '设计文档',
  test: '测试文档',
  other: '其他',
};

/** 将日期值统一为 YYYY-MM-DD */
export function dateString(value?: any): string | undefined {
  if (!value) {
    return undefined;
  }
  if (typeof value === 'string') {
    return value.slice(0, 10);
  }
  return value.format?.('YYYY-MM-DD');
}
