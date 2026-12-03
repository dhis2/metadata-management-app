import i18n from '@dhis2/d2-i18n'
import {
    Button,
    CircularLoader,
    Field,
    OrganisationUnitTree,
    OrganisationUnitTreeProps,
} from '@dhis2/ui'
import { useQuery } from '@tanstack/react-query'
import React, { useMemo, useState } from 'react'
import { FieldRenderProps } from 'react-final-form'
import { useBoundResourceQueryFn } from '../../../lib/query/useBoundQueryFn'
import { useSystemOrgUnits } from '../../../lib/systemOrgUnits/systemOrgUnitsStore'
import css from './ValueTypeFields.module.css'

type OrganisationUnitSingleSelectFieldProps = Pick<
    FieldRenderProps<string>,
    'input' | 'meta'
> & {
    label?: string
    required?: boolean
}

type SelectedOrgUnit = { id: string; path: string; displayName: string }

/** "/a/b/c" => ["/a", "/a/b"] */
const getAncestorPaths = (path: string) => {
    const ids = path.split('/').filter(Boolean)
    return ids.slice(0, -1).map((_, i) => `/${ids.slice(0, i + 1).join('/')}`)
}

/**
 * Hierarchical single-select for ORGANISATION_UNIT value types.
 * The form value is the UID of the selected organisation unit.
 */
export function OrganisationUnitSingleSelectField({
    input,
    meta,
    label,
    required,
}: OrganisationUnitSingleSelectFieldProps) {
    const queryFn = useBoundResourceQueryFn()
    const roots = useSystemOrgUnits()
    const [selectedInSession, setSelectedInSession] = useState<
        SelectedOrgUnit | undefined
    >()

    const value = input.value
    const selectedFromSession =
        selectedInSession?.id === value ? selectedInSession : undefined

    // Resolve the path of a previously saved org unit, so it can be shown as
    // selected and expanded in the tree
    const savedOrgUnit = useQuery({
        queryKey: [
            {
                resource: 'organisationUnits',
                id: value,
                params: { fields: ['id', 'path', 'displayName'] },
            },
        ] as const,
        queryFn: queryFn<SelectedOrgUnit>,
        enabled: !!value && !selectedFromSession,
        staleTime: Infinity,
        retry: false,
    })

    const selected =
        selectedFromSession ?? (value ? savedOrgUnit.data : undefined)
    const isResolvingSaved =
        !!value && !selectedFromSession && savedOrgUnit.isInitialLoading

    const rootIds = useMemo(() => roots.map((ou) => ou.id), [roots])

    // only read by the tree on mount, which happens after the saved value is resolved
    const initiallyExpanded = [
        ...roots.map((ou) => ou.path),
        ...(selected ? getAncestorPaths(selected.path) : []),
    ]

    const handleChange: OrganisationUnitTreeProps['onChange'] = ({
        id,
        path,
        displayName,
        checked,
    }) => {
        if (checked) {
            setSelectedInSession({ id, path, displayName })
            input.onChange(id)
        } else {
            setSelectedInSession(undefined)
            input.onChange('')
        }
        input.onBlur()
    }

    const handleClear = () => {
        setSelectedInSession(undefined)
        input.onChange('')
        input.onBlur()
    }

    const hasError = meta.touched && !!meta.error

    let treeContent: React.ReactNode = i18n.t('No organisation units available')
    if (isResolvingSaved) {
        treeContent = <CircularLoader small />
    } else if (rootIds.length > 0) {
        treeContent = (
            <OrganisationUnitTree
                roots={rootIds}
                singleSelection
                onChange={handleChange}
                selected={selected ? [selected.path] : []}
                initiallyExpanded={initiallyExpanded}
            />
        )
    }

    return (
        <Field
            label={label}
            required={required}
            name={input.name}
            error={hasError}
            validationText={hasError ? meta.error : undefined}
        >
            <div
                className={css.orgUnitTreeWrapper}
                data-test={`${input.name}-orgunit-tree`}
            >
                {treeContent}
            </div>
            {value && (
                <div className={css.orgUnitSelection}>
                    <span>
                        {i18n.t('Selected: {{name}}', {
                            name: selected?.displayName ?? value,
                            interpolation: { escapeValue: false },
                            nsSeparator: '~:~',
                        })}
                    </span>
                    <Button small secondary onClick={handleClear}>
                        {i18n.t('Clear')}
                    </Button>
                </div>
            )}
        </Field>
    )
}
