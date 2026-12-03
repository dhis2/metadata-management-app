import i18n from '@dhis2/d2-i18n'
import { Button, Field, Radio } from '@dhis2/ui'
import React from 'react'
import { FieldRenderProps } from 'react-final-form'
import css from './ValueTypeFields.module.css'

type BooleanRadioFieldProps = Pick<
    FieldRenderProps<string>,
    'input' | 'meta'
> & {
    label?: string
    required?: boolean
}

/**
 * Yes/No field for BOOLEAN value types.
 * Value is 'true', 'false' or '' (no value). Unlike a checkbox, this allows
 * the user to distinguish between "No" and "not set", and to clear the value.
 */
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
        <Field
            label={label}
            required={required}
            name={input.name}
            error={hasError}
            validationText={hasError ? meta.error : undefined}
        >
            <div className={css.booleanOptions}>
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
                {!!value && (
                    <Button small secondary onClick={() => handleChange('')}>
                        {i18n.t('Clear')}
                    </Button>
                )}
            </div>
        </Field>
    )
}
