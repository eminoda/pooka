import type { PageDocument } from '@pooka/protocol'

const createdAt = '2026-01-01T00:00:00.000Z'

export function createCrudDocument(): PageDocument {
  return {
    documentId: 'document_users',
    schemaVersion: '1.0.0',
    revision: 0,
    root: {
      id: 'page_users',
      type: 'page',
      version: 1,
      props: {
        title: '用户管理',
      },
      children: [
        {
          id: 'heading_users',
          type: 'heading',
          version: 1,
          props: {
            text: '用户管理',
            level: 1,
          },
        },
        {
          id: 'text_users_intro',
          type: 'text',
          version: 1,
          props: {
            text: '维护用户资料，支持筛选、排序、分页，以及行级编辑与删除操作。',
            tone: 'muted',
          },
        },
        {
          id: 'section_users',
          type: 'section',
          version: 1,
          props: {
            title: '用户列表',
          },
          children: [
            {
              id: 'grid_overview_metrics',
              type: 'grid',
              version: 1,
              props: {
                columns: 3,
                gap: 'md',
              },
              children: [
                {
                  id: 'stat_total_users',
                  type: 'statistic',
                  version: 1,
                  props: {
                    title: 'Total users',
                    value: '1,284',
                    description: '+12.4% vs last month',
                    trend: 'up',
                  },
                },
                {
                  id: 'stat_active_users',
                  type: 'statistic',
                  version: 1,
                  props: {
                    title: 'Active users',
                    value: '932',
                    description: '72.6% activation rate',
                    trend: 'neutral',
                  },
                },
                {
                  id: 'stat_churn_risk',
                  type: 'statistic',
                  version: 1,
                  props: {
                    title: 'Churn risk',
                    value: '3.8%',
                    description: '-0.7% vs last week',
                    trend: 'down',
                  },
                },
              ],
            },
            {
              id: 'tabs_user_workspace',
              type: 'tabs',
              version: 1,
              props: {
                defaultValue: 'overview',
              },
              children: [
                {
                  id: 'tab_overview',
                  type: 'tab-panel',
                  version: 1,
                  props: {
                    value: 'overview',
                    label: 'Overview',
                    description: 'Basic account metadata and current summary.',
                  },
                  children: [
                    {
                      id: 'card_user_profile',
                      type: 'card',
                      version: 1,
                      props: {
                        title: 'Default profile',
                        description: 'A reusable content container for detail modules.',
                      },
                      children: [
                        {
                          id: 'descriptions_user_profile',
                          type: 'descriptions',
                          version: 1,
                          props: {
                            title: 'Account details',
                            columns: 2,
                            items: [
                              { key: 'owner', label: 'Owner', value: 'Ada Lovelace' },
                              { key: 'plan', label: 'Plan', value: 'Enterprise' },
                              { key: 'region', label: 'Region', value: 'CN / Shanghai' },
                              { key: 'updatedAt', label: 'Updated at', value: '2026-01-01 08:00' },
                            ],
                          },
                        },
                      ],
                    },
                  ],
                },
                {
                  id: 'tab_actions',
                  type: 'tab-panel',
                  version: 1,
                  props: {
                    value: 'actions',
                    label: 'Actions',
                    description: 'Drawer can host side workflows without leaving the list page.',
                  },
                  children: [
                    {
                      id: 'drawer_user_insights',
                      type: 'drawer',
                      version: 1,
                      props: {
                        title: 'User insights',
                        description: 'Side panel for contextual analysis and assistant suggestions.',
                        triggerLabel: 'Open drawer',
                        side: 'right',
                      },
                      children: [
                        {
                          id: 'text_drawer_intro',
                          type: 'text',
                          version: 1,
                          props: {
                            text: 'This drawer can later host form flows, timelines, audit logs, or AI suggestions.',
                            tone: 'muted',
                          },
                        },
                        {
                          id: 'descriptions_drawer_meta',
                          type: 'descriptions',
                          version: 1,
                          props: {
                            title: 'Current focus',
                            columns: 1,
                            items: [
                              { key: 'intent', label: 'Intent', value: 'Retention follow-up' },
                              { key: 'nextStep', label: 'Next step', value: 'Open detail workflow' },
                            ],
                          },
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              id: 'table_users',
              type: 'data-table',
              version: 1,
              props: {
                queryId: 'query_users',
                rowKey: 'id',
                toolbarActions: [
                  {
                    id: 'create_user',
                    label: '新增用户',
                    actionId: 'action_open_create_dialog',
                    group: 'primary',
                    tone: 'primary',
                  },
                  {
                    id: 'create_user_page',
                    label: '新增用户（页面）',
                    actionId: 'action_navigate_create_page',
                    group: 'primary',
                    tone: 'secondary',
                  },
                ],
              },
              features: [
                {
                  type: 'table.pagination',
                  version: 1,
                  config: {
                    mode: 'server',
                    defaultPageSize: 10,
                    pageSizeOptions: [5, 10, 20],
                  },
                },
                {
                  type: 'table.sorting',
                  version: 1,
                  config: {
                    mode: 'server',
                  },
                },
                {
                  type: 'table.filter',
                  version: 1,
                  config: {
                    mode: 'server',
                    placeholder: '搜索用户...',
                  },
                },
                {
                  type: 'table.advancedSearch',
                  version: 1,
                  config: {
                    fields: [
                      {
                        id: 'search_name',
                        field: 'name',
                        label: '姓名',
                        valueType: 'text',
                        placeholder: '按姓名搜索',
                      },
                      {
                        id: 'search_email',
                        field: 'email',
                        label: '邮箱',
                        valueType: 'text',
                        placeholder: '按邮箱搜索',
                      },
                      {
                        id: 'search_active',
                        field: 'active',
                        label: '启用',
                        valueType: 'boolean',
                      },
                    ],
                  },
                },
                {
                  type: 'table.selection',
                  version: 1,
                  config: {
                    mode: 'multiple',
                  },
                },
                {
                  type: 'table.columnVisibility',
                  version: 1,
                  config: {
                    defaultHidden: [],
                    defaultOrder: ['column_name', 'column_email'],
                    allowReorder: true,
                    widthMode: 'auto',
                  },
                },
                {
                  type: 'table.batchActions',
                  version: 1,
                  config: {
                    actions: [
                      { id: 'batchEnable', label: '批量启用', tone: 'default', requireSelection: true },
                      { id: 'batchDelete', label: '批量删除', tone: 'destructive', requireSelection: true },
                    ],
                  },
                },
                {
                  type: 'table.rowActions',
                  version: 1,
                  config: {
                    actions: [
                      { id: 'detail', label: '详情（弹框）', tone: 'default' },
                      { id: 'detail_page', label: '详情（页面）', tone: 'default' },
                      { id: 'edit', label: '编辑', tone: 'default' },
                      { id: 'edit_page', label: '编辑（页面）', tone: 'default' },
                      { id: 'delete', label: '删除', tone: 'destructive' },
                    ],
                  },
                },
                {
                  type: 'table.inlineEdit',
                  version: 1,
                  config: {
                    enabled: true,
                    editableFields: ['name', 'email'],
                  },
                },
                {
                  type: 'table.expandableRow',
                  version: 1,
                  config: {
                    enabled: true,
                  },
                },
                {
                  type: 'table.savedView',
                  version: 1,
                  config: {
                    storage: 'local',
                  },
                },
              ],
              children: [
                {
                  id: 'column_name',
                  type: 'table-column',
                  version: 1,
                  props: {
                    field: 'name',
                    title: '姓名',
                    valueType: 'text',
                  },
                },
                {
                  id: 'column_email',
                  type: 'table-column',
                  version: 1,
                  props: {
                    field: 'email',
                    title: '邮箱',
                    valueType: 'text',
                  },
                },
              ],
            },
          ],
        },
        {
          id: 'dialog_create_user',
          type: 'dialog',
          version: 1,
          props: {
            title: '新增用户',
            description: '填写用户基础资料。',
            triggerLabel: '新增用户',
            triggerMode: 'external',
          },
          children: [
            {
              id: 'form_create_user',
              type: 'form',
              version: 1,
              props: {
                submitLabel: '保存用户',
                submitActionId: 'action_create_user',
              },
              children: [
                {
                  id: 'field_user_name',
                  type: 'field',
                  version: 1,
                  props: {
                    name: 'name',
                    label: '姓名',
                    valueType: 'text',
                    required: true,
                    placeholder: '请输入姓名',
                  },
                },
                {
                  id: 'field_user_email',
                  type: 'field',
                  version: 1,
                  props: {
                    name: 'email',
                    label: '邮箱',
                    valueType: 'text',
                    required: true,
                    placeholder: '请输入邮箱',
                  },
                },
                {
                  id: 'field_user_active',
                  type: 'field',
                  version: 1,
                  props: {
                    name: 'active',
                    label: '启用',
                    valueType: 'boolean',
                    required: false,
                  },
                },
              ],
            },
          ],
        },
        {
          id: 'dialog_edit_user',
          type: 'dialog',
          version: 1,
          props: {
            title: '编辑用户',
            description: '点击表格中的编辑按钮后，这里会自动回填当前行数据。',
            triggerLabel: '打开编辑弹框',
            triggerMode: 'external',
          },
          children: [
            {
              id: 'form_edit_user',
              type: 'form',
              version: 1,
              props: {
                submitLabel: '保存修改',
                submitActionId: 'action_edit_user',
              },
              children: [
                {
                  id: 'field_edit_user_name',
                  type: 'field',
                  version: 1,
                  props: {
                    name: 'name',
                    label: '姓名',
                    valueType: 'text',
                    required: true,
                    placeholder: '请输入姓名',
                  },
                },
                {
                  id: 'field_edit_user_email',
                  type: 'field',
                  version: 1,
                  props: {
                    name: 'email',
                    label: '邮箱',
                    valueType: 'text',
                    required: true,
                    placeholder: '请输入邮箱',
                  },
                },
                {
                  id: 'field_edit_user_active',
                  type: 'field',
                  version: 1,
                  props: {
                    name: 'active',
                    label: '启用',
                    valueType: 'boolean',
                    required: false,
                  },
                },
              ],
            },
          ],
        },
        {
          id: 'dialog_detail_user',
          type: 'dialog',
          version: 1,
          props: {
            title: '用户详情',
            description: '默认展示弹框模式。可切换到页面模式进入 RESTful 详情页。',
            triggerLabel: '查看详情',
            triggerMode: 'external',
          },
          children: [
            {
              id: 'card_user_detail_dialog',
              type: 'card',
              version: 1,
              props: {
                title: '用户详情概览',
                description: '这里展示只读信息，可扩展审计记录、生命周期信息等。',
              },
              children: [
                {
                  id: 'descriptions_user_detail_dialog',
                  type: 'descriptions',
                  version: 1,
                  props: {
                    title: '摘要信息',
                    columns: 2,
                    items: [
                      { key: 'mode', label: '展示模式', value: 'Dialog (default)' },
                      { key: 'resource', label: '资源路由', value: '/playground/crud?template=detail&recordId={id}' },
                      { key: 'editable', label: '是否可编辑', value: '否（只读）' },
                      { key: 'source', label: '来源', value: 'CRUD 行操作触发' },
                    ],
                  },
                },
              ],
            },
          ],
        },
      ],
    },
    dataSources: [
      {
        id: 'local_demo',
        type: 'http',
        config: {
          baseUrl: '',
        },
      },
    ],
    queries: [{
      id: 'query_users',
      dataSourceId: 'local_demo',
      method: 'GET',
      path: '/api/users',
    }],
    bindings: [
      {
        id: 'binding_users_table_data',
        target: {
          nodeId: 'table_users',
          prop: 'data',
        },
        source: {
          kind: 'query',
          queryId: 'query_users',
        },
      },
    ],
    actions: [
      {
        id: 'action_open_create_dialog',
        type: 'runtime.dialog.open',
        version: 1,
        input: {
          dialogId: 'dialog_create_user',
        },
      },
      {
        id: 'action_navigate_create_page',
        type: 'runtime.navigate',
        version: 1,
        input: {
          to: '/playground/crud?template=create',
        },
      },
      {
        id: 'action_close_create_dialog',
        type: 'runtime.dialog.close',
        version: 1,
        input: {
          dialogId: 'dialog_create_user',
        },
      },
      {
        id: 'action_store_create_form',
        type: 'runtime.form.setValues',
        version: 1,
        input: {
          formId: 'form_create_user',
        },
      },
      {
        id: 'action_start_create_submit',
        type: 'runtime.form.setSubmitting',
        version: 1,
        input: {
          formId: 'form_create_user',
          submitting: true,
        },
      },
      {
        id: 'action_create_user',
        type: 'data.command',
        version: 1,
        input: {
          method: 'POST',
          url: '/api/users',
          body: {
            kind: 'event',
            path: ['values'],
          },
        },
        onSuccess: [
          'action_refresh_users',
          'action_close_create_dialog',
          'action_finish_create_submit',
          'action_create_success',
        ],
        onError: [
          'action_finish_create_submit',
          'action_create_error',
        ],
      },
      {
        id: 'action_refresh_users',
        type: 'data.invalidate',
        version: 1,
        input: {
          queryId: 'query_users',
        },
      },
      {
        id: 'action_finish_create_submit',
        type: 'runtime.form.setSubmitting',
        version: 1,
        input: {
          formId: 'form_create_user',
          submitting: false,
        },
      },
      {
        id: 'action_create_success',
        type: 'feedback.toast',
        version: 1,
        input: {
          tone: 'success',
          text: '用户创建成功',
        },
      },
      {
        id: 'action_create_error',
        type: 'feedback.toast',
        version: 1,
        input: {
          tone: 'error',
          text: '用户创建失败',
        },
      },
      {
        id: 'action_open_edit_dialog',
        type: 'runtime.dialog.open',
        version: 1,
        input: {
          dialogId: 'dialog_edit_user',
          whenActionId: 'edit',
        },
      },
      {
        id: 'action_navigate_edit_page',
        type: 'runtime.navigate',
        version: 1,
        input: {
          to: '/playground/crud?template=edit&recordId={id}',
          whenActionId: 'edit_page',
        },
      },
      {
        id: 'action_close_edit_dialog',
        type: 'runtime.dialog.close',
        version: 1,
        input: {
          dialogId: 'dialog_edit_user',
        },
      },
      {
        id: 'action_open_detail_dialog',
        type: 'runtime.dialog.open',
        version: 1,
        input: {
          dialogId: 'dialog_detail_user',
          whenActionId: 'detail',
        },
      },
      {
        id: 'action_close_detail_dialog',
        type: 'runtime.dialog.close',
        version: 1,
        input: {
          dialogId: 'dialog_detail_user',
        },
      },
      {
        id: 'action_navigate_detail_page',
        type: 'runtime.navigate',
        version: 1,
        input: {
          to: '/playground/crud?template=detail&recordId={id}',
          whenActionId: 'detail_page',
        },
      },
      {
        id: 'action_open_user_insights_drawer',
        type: 'runtime.dialog.open',
        version: 1,
        input: {
          dialogId: 'drawer_user_insights',
        },
      },
      {
        id: 'action_close_user_insights_drawer',
        type: 'runtime.dialog.close',
        version: 1,
        input: {
          dialogId: 'drawer_user_insights',
        },
      },
      {
        id: 'action_fill_edit_form',
        type: 'runtime.form.setValues',
        version: 1,
        input: {
          formId: 'form_edit_user',
          whenActionId: 'edit',
        },
      },
      {
        id: 'action_start_edit_submit',
        type: 'runtime.form.setSubmitting',
        version: 1,
        input: {
          formId: 'form_edit_user',
          submitting: true,
        },
      },
      {
        id: 'action_finish_edit_submit',
        type: 'runtime.form.setSubmitting',
        version: 1,
        input: {
          formId: 'form_edit_user',
          submitting: false,
        },
      },
      {
        id: 'action_edit_success',
        type: 'feedback.toast',
        version: 1,
        input: {
          tone: 'success',
          text: '已载入并保存编辑表单（MVP 演示）',
        },
      },
      {
        id: 'action_batch_enable_feedback',
        type: 'feedback.toast',
        version: 1,
        input: {
          whenActionId: 'batchEnable',
          tone: 'success',
          text: '已触发批量启用（MVP 演示）',
        },
      },
      {
        id: 'action_batch_delete_feedback',
        type: 'feedback.toast',
        version: 1,
        input: {
          whenActionId: 'batchDelete',
          tone: 'error',
          text: '已触发批量删除（MVP 演示）',
        },
      },
      {
        id: 'action_delete_feedback',
        type: 'feedback.toast',
        version: 1,
        input: {
          whenActionId: 'delete',
          tone: 'info',
          text: '删除动作已触发（MVP 演示）',
        },
      },
    ],
    eventBindings: [
      {
        id: 'event_open_create_dialog',
        sourceNodeId: 'dialog_create_user',
        event: 'dialog.openRequest',
        actions: ['action_open_create_dialog'],
      },
      {
        id: 'event_close_create_dialog',
        sourceNodeId: 'dialog_create_user',
        event: 'dialog.closeRequest',
        actions: ['action_close_create_dialog'],
      },
      {
        id: 'event_submit_create_user',
        sourceNodeId: 'form_create_user',
        event: 'form.submit',
        actions: [
          'action_store_create_form',
          'action_start_create_submit',
          'action_create_user',
        ],
      },
      {
        id: 'event_open_edit_dialog',
        sourceNodeId: 'table_users',
        event: 'table.rowAction',
        actions: [
          'action_open_detail_dialog',
          'action_navigate_detail_page',
          'action_fill_edit_form',
          'action_open_edit_dialog',
          'action_navigate_edit_page',
          'action_delete_feedback',
        ],
      },
      {
        id: 'event_batch_action_users',
        sourceNodeId: 'table_users',
        event: 'table.batchAction',
        actions: [
          'action_batch_enable_feedback',
          'action_batch_delete_feedback',
        ],
      },
      {
        id: 'event_close_edit_dialog',
        sourceNodeId: 'dialog_edit_user',
        event: 'dialog.closeRequest',
        actions: ['action_close_edit_dialog'],
      },
      {
        id: 'event_close_detail_dialog',
        sourceNodeId: 'dialog_detail_user',
        event: 'dialog.closeRequest',
        actions: ['action_close_detail_dialog'],
      },
      {
        id: 'event_open_user_insights_drawer',
        sourceNodeId: 'drawer_user_insights',
        event: 'dialog.openRequest',
        actions: ['action_open_user_insights_drawer'],
      },
      {
        id: 'event_close_user_insights_drawer',
        sourceNodeId: 'drawer_user_insights',
        event: 'dialog.closeRequest',
        actions: ['action_close_user_insights_drawer'],
      },
      {
        id: 'event_submit_edit_user',
        sourceNodeId: 'form_edit_user',
        event: 'form.submit',
        actions: [
          'action_start_edit_submit',
          'action_finish_edit_submit',
          'action_close_edit_dialog',
          'action_edit_success',
        ],
      },
    ],
    metadata: {
      title: '用户管理',
      createdAt,
      updatedAt: createdAt,
    },
  }
}
