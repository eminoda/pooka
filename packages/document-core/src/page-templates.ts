import type {
  ASTNode,
  EventBinding,
  PageDocument,
  RuntimeActionDefinition,
} from '@pooka/protocol'

const createdAt = '2026-01-01T00:00:00.000Z'

interface TemplateOptions {
  title: string
  documentId?: string
}

function baseDocument(
  documentId: string,
  title: string,
  children: ASTNode[],
  extras?: Partial<Pick<PageDocument, 'dataSources' | 'queries' | 'bindings' | 'actions' | 'eventBindings'>>,
): PageDocument {
  return {
    documentId,
    schemaVersion: '1.0.0',
    revision: 0,
    root: {
      id: `${documentId}_page`,
      type: 'page',
      version: 1,
      props: { title },
      children,
    },
    dataSources: extras?.dataSources ?? [],
    queries: extras?.queries ?? [],
    bindings: extras?.bindings ?? [],
    actions: extras?.actions ?? [],
    eventBindings: extras?.eventBindings ?? [],
    metadata: {
      title,
      createdAt,
      updatedAt: createdAt,
    },
  }
}

function createSubmitToastActions(formId: string, actionPrefix: string): {
  actions: RuntimeActionDefinition[]
  eventBindings: EventBinding[]
} {
  return {
    actions: [
      {
        id: `${actionPrefix}_store_values`,
        type: 'runtime.form.setValues',
        version: 1,
        input: { formId },
      },
      {
        id: `${actionPrefix}_submitting_start`,
        type: 'runtime.form.setSubmitting',
        version: 1,
        input: { formId, submitting: true },
      },
      {
        id: `${actionPrefix}_submitting_end`,
        type: 'runtime.form.setSubmitting',
        version: 1,
        input: { formId, submitting: false },
      },
      {
        id: `${actionPrefix}_toast`,
        type: 'feedback.toast',
        version: 1,
        input: {
          tone: 'success',
          text: 'Saved successfully',
        },
      },
    ],
    eventBindings: [{
      id: `${actionPrefix}_submit`,
      sourceNodeId: formId,
      event: 'form.submit',
      actions: [
        `${actionPrefix}_store_values`,
        `${actionPrefix}_submitting_start`,
        `${actionPrefix}_submitting_end`,
        `${actionPrefix}_toast`,
      ],
    }],
  }
}

export function createListDocument({
  title,
  documentId = 'document_list',
}: TemplateOptions): PageDocument {
  return baseDocument(documentId, title, [
    {
      id: 'heading_list',
      type: 'heading',
      version: 1,
      props: { text: title, level: 1 },
    },
    {
      id: 'text_list_intro',
      type: 'text',
      version: 1,
      props: {
        text: 'A standard list page with filtering, sorting, pagination, and row actions.',
        tone: 'muted',
      },
    },
    {
      id: 'section_list',
      type: 'section',
      version: 1,
      props: { title: 'Records' },
      children: [{
        id: 'table_list',
        type: 'data-table',
        version: 1,
        props: {
          queryId: 'query_list',
          rowKey: 'id',
        },
        features: [
          {
            type: 'table.pagination',
            version: 1,
            config: {
              mode: 'client',
              defaultPageSize: 10,
              pageSizeOptions: [10, 20, 50],
            },
          },
          {
            type: 'table.sorting',
            version: 1,
            config: { mode: 'client' },
          },
          {
            type: 'table.filter',
            version: 1,
            config: {
              mode: 'client',
              placeholder: 'Search records...',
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
                  label: 'Name',
                  valueType: 'text',
                  placeholder: 'Search by name',
                },
                {
                  id: 'search_status',
                  field: 'status',
                  label: 'Status',
                  valueType: 'select',
                  options: [
                    { label: 'Active', value: 'active' },
                    { label: 'Draft', value: 'draft' },
                    { label: 'Inactive', value: 'inactive' },
                  ],
                },
              ],
            },
          },
          {
            type: 'table.selection',
            version: 1,
            config: { mode: 'multiple' },
          },
          {
            type: 'table.columnVisibility',
            version: 1,
            config: {
              defaultHidden: [],
              defaultOrder: ['column_name', 'column_status'],
              allowReorder: true,
              widthMode: 'auto',
            },
          },
          {
            type: 'table.batchActions',
            version: 1,
            config: {
              actions: [
                { id: 'batchArchive', label: 'Archive selected', tone: 'default', requireSelection: true },
                { id: 'batchDelete', label: 'Delete selected', tone: 'destructive', requireSelection: true },
              ],
            },
          },
          {
            type: 'table.rowActions',
            version: 1,
            config: {
              actions: [
                { id: 'view', label: 'View', tone: 'default' },
                { id: 'edit', label: 'Edit', tone: 'default' },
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
              title: 'Name',
              valueType: 'text',
            },
          },
          {
            id: 'column_status',
            type: 'table-column',
            version: 1,
            props: {
              field: 'status',
              title: 'Status',
              valueType: 'text',
            },
          },
        ],
      }],
    },
  ], {
    dataSources: [{
      id: 'local_demo',
      type: 'http',
      config: { baseUrl: '' },
    }],
    queries: [{
      id: 'query_list',
      dataSourceId: 'local_demo',
      method: 'GET',
      path: '/api/users',
    }],
    bindings: [{
      id: 'binding_list_table_data',
      target: { nodeId: 'table_list', prop: 'data' },
      source: { kind: 'query', queryId: 'query_list' },
    }],
    actions: [{
      id: 'action_list_row_feedback',
      type: 'feedback.toast',
      version: 1,
      input: { tone: 'info', text: 'Row action triggered' },
    }, {
      id: 'action_list_batch_archive_feedback',
      type: 'feedback.toast',
      version: 1,
      input: { whenActionId: 'batchArchive', tone: 'success', text: 'Batch archive triggered' },
    }, {
      id: 'action_list_batch_delete_feedback',
      type: 'feedback.toast',
      version: 1,
      input: { whenActionId: 'batchDelete', tone: 'error', text: 'Batch delete triggered' },
    }],
    eventBindings: [{
      id: 'event_list_row_action',
      sourceNodeId: 'table_list',
      event: 'table.rowAction',
      actions: ['action_list_row_feedback'],
    }, {
      id: 'event_list_batch_action',
      sourceNodeId: 'table_list',
      event: 'table.batchAction',
      actions: ['action_list_batch_archive_feedback', 'action_list_batch_delete_feedback'],
    }],
  })
}

export function createDetailDocument({
  title,
  documentId = 'document_detail',
}: TemplateOptions): PageDocument {
  return baseDocument(documentId, title, [
    {
      id: 'heading_detail',
      type: 'heading',
      version: 1,
      props: { text: title, level: 1 },
    },
    {
      id: 'text_detail_intro',
      type: 'text',
      version: 1,
      props: {
        text: 'A standard detail page with summary and grouped information.',
        tone: 'muted',
      },
    },
    {
      id: 'grid_detail',
      type: 'grid',
      version: 1,
      props: { columns: 2, gap: 'md' },
      children: [
        {
          id: 'section_detail_summary',
          type: 'section',
          version: 1,
          props: { title: 'Summary' },
          children: [
            {
              id: 'text_detail_name',
              type: 'text',
              version: 1,
              props: { text: 'Name: Example Record', tone: 'default' },
            },
            {
              id: 'text_detail_status',
              type: 'text',
              version: 1,
              props: { text: 'Status: Active', tone: 'default' },
            },
          ],
        },
        {
          id: 'section_detail_meta',
          type: 'section',
          version: 1,
          props: { title: 'Metadata' },
          children: [
            {
              id: 'text_detail_created',
              type: 'text',
              version: 1,
              props: { text: 'Created at: 2026-01-01', tone: 'default' },
            },
            {
              id: 'text_detail_updated',
              type: 'text',
              version: 1,
              props: { text: 'Updated at: 2026-01-01', tone: 'default' },
            },
          ],
        },
      ],
    },
  ])
}

export function createCreateDocument({
  title,
  documentId = 'document_create',
}: TemplateOptions): PageDocument {
  const formId = 'form_create'
  const formBehavior = createSubmitToastActions(formId, 'action_create')
  return baseDocument(documentId, title, [
    {
      id: 'heading_create',
      type: 'heading',
      version: 1,
      props: { text: title, level: 1 },
    },
    {
      id: 'text_create_intro',
      type: 'text',
      version: 1,
      props: {
        text: 'A standard create page with a primary form.',
        tone: 'muted',
      },
    },
    {
      id: 'section_create_form',
      type: 'section',
      version: 1,
      props: { title: 'Create Record' },
      children: [{
        id: formId,
        type: 'form',
        version: 1,
        props: { submitLabel: 'Create' },
        children: [
          {
            id: 'field_create_name',
            type: 'field',
            version: 1,
            props: {
              name: 'name',
              label: 'Name',
              valueType: 'text',
              required: true,
              placeholder: 'Enter name',
            },
          },
          {
            id: 'field_create_description',
            type: 'field',
            version: 1,
            props: {
              name: 'description',
              label: 'Description',
              valueType: 'textarea',
              required: false,
              placeholder: 'Describe the record',
            },
          },
          {
            id: 'field_create_status',
            type: 'field',
            version: 1,
            props: {
              name: 'status',
              label: 'Status',
              valueType: 'select',
              required: true,
              options: [
                { label: 'Draft', value: 'draft' },
                { label: 'Published', value: 'published' },
              ],
            },
          },
        ],
      }],
    },
  ], formBehavior)
}

export function createEditDocument({
  title,
  documentId = 'document_edit',
}: TemplateOptions): PageDocument {
  const formId = 'form_edit'
  const formBehavior = createSubmitToastActions(formId, 'action_edit')
  return baseDocument(documentId, title, [
    {
      id: 'heading_edit',
      type: 'heading',
      version: 1,
      props: { text: title, level: 1 },
    },
    {
      id: 'text_edit_intro',
      type: 'text',
      version: 1,
      props: {
        text: 'A standard edit page with an editable form and context panel.',
        tone: 'muted',
      },
    },
    {
      id: 'grid_edit',
      type: 'grid',
      version: 1,
      props: { columns: 2, gap: 'md' },
      children: [
        {
          id: 'section_edit_form',
          type: 'section',
          version: 1,
          props: { title: 'Edit Record' },
          children: [{
            id: formId,
            type: 'form',
            version: 1,
            props: { submitLabel: 'Save Changes' },
            children: [
              {
                id: 'field_edit_name',
                type: 'field',
                version: 1,
                props: {
                  name: 'name',
                  label: 'Name',
                  valueType: 'text',
                  required: true,
                  placeholder: 'Enter name',
                },
              },
              {
                id: 'field_edit_status',
                type: 'field',
                version: 1,
                props: {
                  name: 'status',
                  label: 'Status',
                  valueType: 'select',
                  required: true,
                  options: [
                    { label: 'Draft', value: 'draft' },
                    { label: 'Published', value: 'published' },
                  ],
                },
              },
            ],
          }],
        },
        {
          id: 'section_edit_context',
          type: 'section',
          version: 1,
          props: { title: 'Context' },
          children: [
            {
              id: 'text_edit_hint',
              type: 'text',
              version: 1,
              props: {
                text: 'Use this area for side notes, audit info, or related metadata.',
                tone: 'muted',
              },
            },
          ],
        },
      ],
    },
  ], formBehavior)
}
