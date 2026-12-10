import i18n from '@dhis2/d2-i18n'
import { Button, Radio } from '@dhis2/ui'
import React from 'react'
import { FieldRenderProps } from 'react-final-form'
import { HorizontalFieldGroup } from '../../form/helpers'

type BooleanRadioFieldProps = Pick<
    FieldRenderProps<string>,
    'input' | 'meta'
> & {
    label?: string
    required?: boolean
}

export function BooleanRadioField({
    input,
    meta,
    label,
    required,
}: BooleanRadioFieldProps) {
    const hasError = meta.touched && !!meta.error
    const value = input.value

    const handleChange = (newValue: string) => {
        input.onChange(newValue)
        input.onBlur()
    }

    return (
        <HorizontalFieldGroup
            label={label}
            required={required}
            name={input.name}
            error={hasError}
            validationText={hasError ? meta.error : undefined}
        >
            <Radio
                dense
                name={input.name}
                label={i18n.t('Yes')}
                value="true"
                checked={value === 'true'}
                onChange={() => handleChange('true')}
                error={hasError}
            />
            <Radio
                dense
                name={input.name}
                label={i18n.t('No')}
                value="false"
                checked={value === 'false'}
                onChange={() => handleChange('false')}
                error={hasError}
            />
            {!!value && !required && (
                <Button small secondary onClick={() => handleChange('')}>
                    {i18n.t('Clear')}
                </Button>
            )}
        </HorizontalFieldGroup>
    )
}
