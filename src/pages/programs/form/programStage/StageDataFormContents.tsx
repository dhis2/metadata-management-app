import i18n from '@dhis2/d2-i18n'
import {
    CheckboxField,
    Field,
    Table,
    TableBody,
    TableCell,
    TableCellHead,
    TableHead,
    TableRow,
} from '@dhis2/ui'
import React, { useCallback } from 'react'
import { useField, useForm } from 'react-final-form'
import {
    ControlledRenderingOptionsSelect,
    ModelTransfer,
    RenderingOptionsResponse,
    SectionedFormSection,
    StandardFormSectionDescription,
    StandardFormSectionTitle,
    StandardFormSubsectionTitle,
    useNewItemFormComponent,
    useRenderingOptionsQuery,
} from '../../../../components'
import css from '../../../../components/metadataFormControls/ModelTransfer/ModelTransfer.module.css'
import { DataElement } from '../../../../types/generated'
import stageDataFormCss from './StageDataFormContents.module.css'

type ProgramStageDataElementFormValue = {
    id?: string
    dataElement: DataElement
    valueType: string
    optionSet?: { id: string }
    compulsory: boolean
    displayInReports: boolean
    allowFutureDate: boolean
    skipAnalytics: boolean
    skipSynchronization: boolean
    renderType?: {
        MOBILE?: { type: string }
        DESKTOP?: { type: string }
    }
}

const getValueType = (psde: ProgramStageDataElementFormValue): string =>
    psde.valueType ?? psde.dataElement?.valueType

const getOptionSet = (psde: ProgramStageDataElementFormValue): string =>
    psde.optionSet?.id ?? psde.dataElement?.optionSet?.id

const defaultRenderType = {
    MOBILE: { type: 'DEFAULT' },
    DESKTOP: { type: 'DEFAULT' },
}

type BooleanPsdeProperty =
    | 'compulsory'
    | 'displayInReports'
    | 'skipAnalytics'
    | 'skipSynchronization'
    | 'allowFutureDate'

type Device = 'DESKTOP' | 'MOBILE'

/*
 * Each row is a memoized controlled component writing with
 * form.change. Dirty tracking still works because the parent
 * programStageDataElements field is registered (and patched as a whole)
 */
const StageDataElementRow = React.memo(function StageDataElementRow({
    psde,
    index,
    fieldName,
    showAllowFutureDate,
    renderingOptions,
    renderingOptionsLoading,
}: {
    psde: ProgramStageDataElementFormValue
    index: number
    fieldName: string
    showAllowFutureDate: boolean
    renderingOptions: RenderingOptionsResponse | undefined
    renderingOptionsLoading: boolean
}) {
    const form = useForm()
    const valueType = getValueType(psde)
    const hasOptionSet = !!getOptionSet(psde)
    const rowPath = `${fieldName}[${index}]`
    const isDateType = valueType === 'DATE'

    const onCheckboxChange =
        (key: BooleanPsdeProperty) => (payload: { checked: boolean }) =>
            form.change(`${rowPath}.${key}`, payload.checked)

    const onRenderTypeChange = (device: Device) => (value: string) =>
        form.change(`${rowPath}.renderType`, {
            DESKTOP: { type: psde.renderType?.DESKTOP?.type ?? 'DEFAULT' },
            MOBILE: { type: psde.renderType?.MOBILE?.type ?? 'DEFAULT' },
            [device]: { type: value },
        })

    const renderBooleanCell = (
        property: BooleanPsdeProperty,
        disabled = false
    ) => (
        <TableCell>
            <CheckboxField
                name={`${rowPath}.${property}`}
                checked={!!psde[property]}
                disabled={disabled}
                onChange={onCheckboxChange(property)}
            />
        </TableCell>
    )

    const renderRenderTypeCell = (device: Device) => (
        <TableCell>
            <ControlledRenderingOptionsSelect
                data={renderingOptions}
                loading={renderingOptionsLoading}
                classLookup="programstagedataelement"
                device={device}
                valueType={valueType}
                hasOptionSet={hasOptionSet}
                value={psde.renderType?.[device]?.type ?? 'DEFAULT'}
                onChange={onRenderTypeChange(device)}
                required
            />
        </TableCell>
    )

    return (
        <TableRow>
            <TableCell>{psde.dataElement.displayName}</TableCell>
            {renderBooleanCell('compulsory')}
            {renderBooleanCell('displayInReports')}
            {renderBooleanCell('skipAnalytics')}
            {renderBooleanCell('skipSynchronization')}
            {showAllowFutureDate &&
                renderBooleanCell('allowFutureDate', !isDateType)}
            {renderRenderTypeCell('DESKTOP')}
            {renderRenderTypeCell('MOBILE')}
        </TableRow>
    )
})

export const StageDataFormContents = React.memo(function StageDataFormContents({
    name,
    sectionLabel,
    isTrackerProgram = true,
}: {
    name: string
    sectionLabel: string
    isTrackerProgram?: boolean
}) {
    const fieldName = isTrackerProgram
        ? 'programStageDataElements'
        : 'programStages[0].programStageDataElements'
    const { input, meta } = useField<ProgramStageDataElementFormValue[]>(
        fieldName,
        {
            multiple: true,
            validateFields: [],
        }
    )

    const loadDataElementForm = useCallback(
        () => import('../../../dataElements/New'),
        []
    )
    const NewItemForm = useNewItemFormComponent(
        isTrackerProgram ? undefined : loadDataElementForm
    )

    const { data: renderingOptions, isLoading: renderingOptionsLoading } =
        useRenderingOptionsQuery()

    const stageHasDateDataElements = input.value.some(
        (psde) => getValueType(psde) === 'DATE'
    )

    return (
        <SectionedFormSection name={name}>
            <StandardFormSectionTitle>{sectionLabel}</StandardFormSectionTitle>
            {isTrackerProgram && (
                <StandardFormSubsectionTitle>
                    {i18n.t('Program stage data', { nsSeparator: '~:~' })}
                </StandardFormSubsectionTitle>
            )}
            <StandardFormSectionDescription>
                {isTrackerProgram
                    ? i18n.t(
                          'Configure data collection for events in this program stage.'
                      )
                    : i18n.t(
                          'Configure data collection for events in this program.'
                      )}
            </StandardFormSectionDescription>
            <Field
                error={meta.invalid}
                validationText={(meta.touched && meta.error?.toString()) || ''}
                name={fieldName}
                className={css.moduleTransferField}
            >
                <ModelTransfer
                    selected={input.value.map((psde) => psde.dataElement)}
                    onChange={({ selected }) => {
                        const existingDataElementsMap = new Map(
                            input.value.map((psde) => [
                                psde.dataElement.id,
                                psde,
                            ])
                        )
                        const selectedDataElements = selected.map((de) => {
                            const existing = existingDataElementsMap.get(de.id)
                            if (existing) {
                                return {
                                    ...existing,
                                    renderType:
                                        existing.renderType ||
                                        defaultRenderType,
                                    optionSet: existing.optionSet,
                                }
                            }
                            const dataElement = de as DataElement
                            return {
                                dataElement: {
                                    id: dataElement.id,
                                    displayName: dataElement.displayName,
                                    optionSet: dataElement.optionSet,
                                },
                                valueType: dataElement.valueType,
                                optionSet: dataElement.optionSet,
                                compulsory: false,
                                displayInReports: false,
                                allowFutureDate: false,
                                skipAnalytics: false,
                                skipSynchronization: false,
                                renderType: defaultRenderType,
                            }
                        })
                        input.onChange(selectedDataElements)
                        input.onBlur()
                    }}
                    leftHeader={i18n.t('Available data elements')}
                    rightHeader={i18n.t('Selected data elements')}
                    filterPlaceholder={i18n.t('Filter available data elements')}
                    filterPlaceholderPicked={i18n.t(
                        'Filter selected data elements'
                    )}
                    maxSelections={Infinity}
                    enableOrderChange={false}
                    NewItemForm={NewItemForm}
                    newItemFormHeader={i18n.t('Add new data element')}
                    query={{
                        resource: 'dataElements',
                        params: {
                            fields: [
                                'id',
                                'displayName',
                                'valueType',
                                'optionSet',
                            ],
                            filter: ['domainType:eq:TRACKER'],
                        },
                    }}
                />
            </Field>
            <StandardFormSubsectionTitle>
                {i18n.t('Configure data items')}
            </StandardFormSubsectionTitle>
            <StandardFormSectionDescription>
                {i18n.t(
                    'Data elements can be collected in different ways with different options.'
                )}
            </StandardFormSectionDescription>
            <div className={stageDataFormCss.tableWrapper}>
                <Table>
                    <TableHead>
                        <TableRow>
                            <TableCellHead
                                className={stageDataFormCss.stickyHead}
                            >
                                {i18n.t('Name')}
                            </TableCellHead>
                            <TableCellHead
                                className={stageDataFormCss.stickyHead}
                            >
                                {i18n.t('Required')}
                            </TableCellHead>
                            <TableCellHead
                                className={stageDataFormCss.stickyHead}
                            >
                                {i18n.t('Display in reports')}
                            </TableCellHead>
                            <TableCellHead
                                className={stageDataFormCss.stickyHead}
                            >
                                {i18n.t('Skip in analytics')}
                            </TableCellHead>
                            <TableCellHead
                                className={stageDataFormCss.stickyHead}
                            >
                                {i18n.t('Skip sync')}
                            </TableCellHead>
                            {stageHasDateDataElements && (
                                <TableCellHead
                                    className={stageDataFormCss.stickyHead}
                                >
                                    {i18n.t('Allow future dates')}
                                </TableCellHead>
                            )}
                            <TableCellHead
                                className={stageDataFormCss.stickyHead}
                            >
                                {i18n.t('Desktop Display')}
                            </TableCellHead>
                            <TableCellHead
                                className={stageDataFormCss.stickyHead}
                            >
                                {i18n.t('Mobile Display')}
                            </TableCellHead>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {input.value.map((psde, index) => (
                            <StageDataElementRow
                                key={psde.id || psde.dataElement.id}
                                psde={psde}
                                index={index}
                                fieldName={fieldName}
                                showAllowFutureDate={stageHasDateDataElements}
                                renderingOptions={renderingOptions}
                                renderingOptionsLoading={
                                    renderingOptionsLoading
                                }
                            />
                        ))}
                    </TableBody>
                </Table>
            </div>
        </SectionedFormSection>
    )
})
