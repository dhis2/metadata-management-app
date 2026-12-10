import {
    SingleSelectField,
    SingleSelectFieldFF,
    SingleSelectOption,
} from '@dhis2/ui'
import { useQuery } from '@tanstack/react-query'
import React, { useMemo } from 'react'
import { Field as FieldRFF, FieldRenderProps } from 'react-final-form'
import { getConstantTranslation, useBoundResourceQueryFn } from '../../../lib'

export type RenderingOptionsResponse = {
    renderingTypes: string[]
    hasOptionSet: boolean
    valueType?: string
    clazz: string
}[]

type Device = 'MOBILE' | 'DESKTOP'

type RenderingOptionsSelectProps = {
    fieldName: string
    index: number
    device: Device
    valueType: string
    hasOptionSet: boolean
    required?: boolean
}

const nonSupportedRenderingOptions: Record<
    string,
    Record<'MOBILE' | 'DESKTOP', string[]>
> = {
    TRUE_ONLY: {
        MOBILE: [
            'VERTICAL_RADIOBUTTONS',
            'HORIZONTAL_RADIOBUTTONS',
            'VERTICAL_CHECKBOXES',
            'HORIZONTAL_CHECKBOXES',
        ],
        DESKTOP: [
            'VERTICAL_RADIOBUTTONS',
            'HORIZONTAL_RADIOBUTTONS',
            'VERTICAL_CHECKBOXES',
            'HORIZONTAL_CHECKBOXES',
        ],
    },
    BOOLEAN: { MOBILE: ['TOGGLE'], DESKTOP: ['TOGGLE'] },
    INTEGER: { MOBILE: ['SPINNER'], DESKTOP: ['SPINNER'] },
    INTEGER_POSITIVE: { MOBILE: ['SPINNER'], DESKTOP: ['SPINNER'] },
    INTEGER_NEGATIVE: { MOBILE: ['SPINNER'], DESKTOP: ['SPINNER'] },
    INTEGER_ZERO_OR_POSITIVE: { MOBILE: ['SPINNER'], DESKTOP: ['SPINNER'] },
    NUMBER: { MOBILE: ['SPINNER'], DESKTOP: ['SPINNER'] },
    UNIT_INTERVAL: { MOBILE: ['SPINNER'], DESKTOP: ['SPINNER'] },
    PERCENTAGE: { MOBILE: ['SPINNER'], DESKTOP: ['SPINNER'] },
    TEXT: { MOBILE: [], DESKTOP: ['GS1_DATAMATRIX'] },
    IMAGE: { MOBILE: [], DESKTOP: ['CANVAS'] },
    MULTI_TEXT: {
        MOBILE: [
            'VERTICAL_RADIOBUTTONS',
            'HORIZONTAL_RADIOBUTTONS',
            'SPINNER',
            'ICON',
            'SHARED_HEADER_RADIOBUTTONS',
        ],
        DESKTOP: [
            'VERTICAL_RADIOBUTTONS',
            'HORIZONTAL_RADIOBUTTONS',
            'SPINNER',
            'ICON',
            'SHARED_HEADER_RADIOBUTTONS',
        ],
    },
}

const nonSupportedRenderingOptionsWhenOptionSet: Record<
    string,
    Record<'MOBILE' | 'DESKTOP', string[]>
> = {
    MULTI_TEXT: {
        MOBILE: [
            'VERTICAL_RADIOBUTTONS',
            'HORIZONTAL_RADIOBUTTONS',
            'SPINNER',
            'ICON',
            'SHARED_HEADER_RADIOBUTTONS',
        ],
        DESKTOP: [
            'VERTICAL_RADIOBUTTONS',
            'HORIZONTAL_RADIOBUTTONS',
            'SPINNER',
            'ICON',
            'SHARED_HEADER_RADIOBUTTONS',
        ],
    },
    TEXT: {
        MOBILE: ['SPINNER', 'ICON'],
        DESKTOP: ['SPINNER', 'ICON', 'VERTICAL_RADIOBUTTONS'],
    },
    LONG_TEXT: {
        MOBILE: [
            'DROPDOWN',
            'HORIZONTAL_RADIOBUTTONS',
            'VERTICAL_CHECKBOXES',
            'HORIZONTAL_CHECKBOXES',
            'SHARED_HEADER_RADIOBUTTONS',
            'ICONS_AS_BUTTONS',
            'SPINNER',
            'ICON',
        ],
        DESKTOP: [
            'DROPDOWN',
            'HORIZONTAL_RADIOBUTTONS',
            'VERTICAL_CHECKBOXES',
            'HORIZONTAL_CHECKBOXES',
            'SHARED_HEADER_RADIOBUTTONS',
            'ICONS_AS_BUTTONS',
            'SPINNER',
            'ICON',
        ],
    },
    OPTION_SET: { MOBILE: ['SPINNER', 'ICON'], DESKTOP: ['SPINNER', 'ICON'] },
}

export type RenderingOptionsClass =
    | 'programstagedataelement'
    | 'programtrackedentityattribute'

type SelectOption = { value: string; label: string }

export const useRenderingOptionsQuery = () => {
    const queryFn = useBoundResourceQueryFn()
    return useQuery({
        queryKey: [
            {
                resource: 'staticConfiguration/renderingOptions',
            },
        ],
        queryFn: queryFn<RenderingOptionsResponse>,
    })
}

const getNonSupportedRenderingOptions = ({
    device,
    valueType,
    hasOptionSet,
}: {
    device: Device
    valueType: string
    hasOptionSet: boolean
}) => {
    if (!hasOptionSet) {
        return nonSupportedRenderingOptions[valueType]?.[device] ?? []
    }
    if (valueType) {
        return (
            nonSupportedRenderingOptionsWhenOptionSet[valueType]?.[device] ?? []
        )
    }
    return nonSupportedRenderingOptionsWhenOptionSet.OPTION_SET[device] ?? []
}

export const getOptionsFromData = ({
    data,
    classLookup,
    device,
    valueType,
    hasOptionSet,
}: {
    data: RenderingOptionsResponse | undefined
    classLookup: RenderingOptionsClass
    device: Device
    valueType: string
    hasOptionSet: boolean
}): SelectOption[] => {
    const nonSupported = getNonSupportedRenderingOptions({
        device,
        valueType,
        hasOptionSet,
    })

    return (
        data
            ?.filter((ro) =>
                hasOptionSet ? ro.hasOptionSet : ro.valueType === valueType
            )
            ?.find((ro) => ro.clazz.toLowerCase().includes(classLookup))
            ?.renderingTypes.map((rt) => ({
                value: rt,
                label: getConstantTranslation(rt),
            }))
            ?.filter((rt) => !nonSupported.includes(rt.value)) ?? []
    )
}

const getSelectOptions = ({
    data,
    optionsFromData,
    value,
}: {
    data: RenderingOptionsResponse | undefined
    optionsFromData: SelectOption[]
    value: string | undefined
}): SelectOption[] => {
    const selectedOptions =
        value &&
        (!data ||
            data.length === 0 ||
            !optionsFromData.some((o) => o.value === value))
            ? [{ value, label: getConstantTranslation(value) }]
            : []

    const defaultOptions =
        optionsFromData.length > 0 || selectedOptions.length
            ? []
            : [{ value: 'DEFAULT', label: getConstantTranslation('DEFAULT') }]

    return [...defaultOptions, ...selectedOptions, ...optionsFromData]
}

type ControlledRenderingOptionsSelectProps = {
    value: string | undefined
    onChange: (value: string) => void
    data: RenderingOptionsResponse | undefined
    loading: boolean
    classLookup: RenderingOptionsClass
    device: Device
    valueType: string
    hasOptionSet: boolean
    required?: boolean
}

export const ControlledRenderingOptionsSelect = React.memo(
    function ControlledRenderingOptionsSelect({
        value,
        onChange,
        data,
        loading,
        classLookup,
        device,
        valueType,
        hasOptionSet,
        required = false,
    }: ControlledRenderingOptionsSelectProps) {
        const options = useMemo(
            () =>
                getSelectOptions({
                    value,
                    data,
                    optionsFromData: getOptionsFromData({
                        data,
                        classLookup,
                        device,
                        valueType,
                        hasOptionSet,
                    }),
                }),
            [value, data, classLookup, device, valueType, hasOptionSet]
        )

        return (
            <SingleSelectField
                inputWidth={'150px'}
                loading={loading}
                required={required}
                selected={
                    options.some((o) => o.value === value) ? value : undefined
                }
                onChange={({ selected }) => onChange(selected)}
            >
                {options.map((o) => (
                    <SingleSelectOption
                        key={o.value}
                        value={o.value}
                        label={o.label}
                    />
                ))}
            </SingleSelectField>
        )
    }
)

export const RenderingOptionsSelect = ({
    fieldName,
    index,
    device,
    valueType,
    hasOptionSet,
    required = false,
}: RenderingOptionsSelectProps) => {
    const classLookup: RenderingOptionsClass =
        fieldName === 'programStageDataElements'
            ? 'programstagedataelement'
            : 'programtrackedentityattribute'

    const { data, isLoading } = useRenderingOptionsQuery()

    const optionsFromData = getOptionsFromData({
        data,
        classLookup,
        device,
        valueType,
        hasOptionSet,
    })

    return (
        <FieldRFF<string | undefined>
            inputWidth="100px"
            defaultValue={'DEFAULT'}
            name={`${fieldName}[${index}].renderType.${device}.type`}
            render={(props: FieldRenderProps<string | undefined>) => (
                <SingleSelectFieldFF
                    {...props}
                    inputWidth={'150px'}
                    loading={isLoading}
                    required={required}
                    options={getSelectOptions({
                        data,
                        optionsFromData,
                        value: props.input.value,
                    })}
                />
            )}
        />
    )
}
