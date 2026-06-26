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
              id: 'table_users',
              type: 'data-table',
              version: 1,
              props: {
                queryId: 'query_users',
                rowKey: 'id',
              },
              features: [
                {
                  type: 'table.pagination',
                  version: 1,
                  config: {
                    mode: 'client',
                    defaultPageSize: 10,
                    pageSizeOptions: [5, 10, 20],
                  },
                },
                {
                  type: 'table.sorting',
                  version: 1,
                  config: {
                    mode: 'client',
                  },
                },
                {
                  type: 'table.filter',
                  version: 1,
                  config: {
                    mode: 'client',
                    placeholder: '搜索用户...',
                  },
                },
                {
                  type: 'table.rowActions',
                  version: 1,
                  config: {
                    actions: [
                      { id: 'edit', label: '编辑', tone: 'default' },
                      { id: 'delete', label: '删除', tone: 'destructive' },
                    ],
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
        id: 'action_close_edit_dialog',
        type: 'runtime.dialog.close',
        version: 1,
        input: {
          dialogId: 'dialog_edit_user',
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
          'action_fill_edit_form',
          'action_open_edit_dialog',
          'action_delete_feedback',
        ],
      },
      {
        id: 'event_close_edit_dialog',
        sourceNodeId: 'dialog_edit_user',
        event: 'dialog.closeRequest',
        actions: ['action_close_edit_dialog'],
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
