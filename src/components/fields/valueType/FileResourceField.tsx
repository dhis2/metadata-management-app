import { useConfig, useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import {
    Field,
    FileInput,
    FileInputChangeHandler,
    FileList,
    FileListItem,
} from '@dhis2/ui'
import { useQuery } from '@tanstack/react-query'
import React, { useState } from 'react'
import { FieldRenderProps } from 'react-final-form'
import { useBoundResourceQueryFn } from '../../../lib/query/useBoundQueryFn'
import css from './ValueTypeFields.module.css'

type FileResourceFieldProps = Pick<
    FieldRenderProps<string>,
    'input' | 'meta'
> & {
    label?: string
    required?: boolean
    image?: boolean
}

type FileResourceMeta = { id: string; name: string }

type UploadState =
    | { status: 'uploading'; name: string }
    | { status: 'error'; name: string; error: string }
    | { status: 'done'; id: string; name: string; previewUrl?: string }

type FileResourceCreateResponse = {
    response: { fileResource: { id: string; name: string } }
}

const fileToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(file)
    })

/**
 * Upload field for FILE_RESOURCE and IMAGE value types.
 * The file is uploaded immediately to /fileResources, and the form value
 * is the UID of the created file resource.
 */
export function FileResourceField({
    input,
    meta,
    label,
    required,
    image = false,
}: FileResourceFieldProps) {
    const dataEngine = useDataEngine()
    const queryFn = useBoundResourceQueryFn()
    const { baseUrl } = useConfig()
    const [upload, setUpload] = useState<UploadState | undefined>()

    const value = input.value
    const uploadedThisSession =
        upload?.status === 'done' && upload.id === value ? upload : undefined

    // Look up the name of a previously saved file resource
    const existingFile = useQuery({
        queryKey: [
            {
                resource: 'fileResources',
                id: value,
                params: { fields: ['id', 'name'] },
            },
        ] as const,
        queryFn: queryFn<FileResourceMeta>,
        enabled: !!value && !uploadedThisSession,
        staleTime: Infinity,
        retry: false,
    })

    const handleChange: FileInputChangeHandler = async ({ files }) => {
        const file = files[0]
        if (!(file instanceof File)) {
            return
        }
        setUpload({ status: 'uploading', name: file.name })
        try {
            const [result, previewUrl] = await Promise.all([
                dataEngine.mutate({
                    resource: 'fileResources',
                    type: 'create',
                    // the DOCUMENT domain is not subject to the orphaned
                    // file resource clean up job (unlike DATA_VALUE)
                    data: { file, domain: 'DOCUMENT' },
                }) as Promise<FileResourceCreateResponse>,
                image ? fileToDataUrl(file) : Promise.resolve(undefined),
            ])
            const id = result.response.fileResource.id
            setUpload({ status: 'done', id, name: file.name, previewUrl })
            input.onChange(id)
        } catch (e) {
            console.error(e)
            setUpload({
                status: 'error',
                name: file.name,
                error:
                    e instanceof Error
                        ? e.message
                        : i18n.t('Failed to upload file'),
            })
            input.onChange('')
        }
        input.onBlur()
    }

    const handleRemove = () => {
        setUpload(undefined)
        input.onChange('')
        input.onBlur()
    }

    const uploadError = upload?.status === 'error' ? upload.error : undefined
    const hasError = !!uploadError || (meta.touched && !!meta.error)
    const validationText = uploadError ?? (meta.touched ? meta.error : '')

    const fileName =
        uploadedThisSession?.name ??
        existingFile.data?.name ??
        (existingFile.isError ? value : undefined)

    const previewSrc =
        uploadedThisSession?.previewUrl ??
        (value ? `${baseUrl}/api/fileResources/${value}/data` : undefined)

    const changeLabel = image ? i18n.t('Change image') : i18n.t('Change file')
    const uploadLabel = image ? i18n.t('Upload image') : i18n.t('Upload file')
    const buttonLabel = value ? changeLabel : uploadLabel

    return (
        <Field
            label={label}
            required={required}
            name={input.name}
            error={hasError}
            validationText={validationText}
            helpText={
                upload?.status === 'uploading'
                    ? i18n.t('Uploading {{name}}…', { name: upload.name })
                    : undefined
            }
        >
            <div className={css.fileInputWrapper}>
                {image && value && previewSrc && (
                    <ImagePreview key={previewSrc} src={previewSrc} />
                )}
                <FileInput
                    accept={image ? 'image/*' : '*'}
                    buttonLabel={buttonLabel}
                    multiple={false}
                    name={input.name}
                    onChange={handleChange}
                    error={hasError}
                    disabled={upload?.status === 'uploading'}
                    dataTest={`${input.name}-file-input`}
                />
            </div>
            <FileList>
                {value && (
                    <FileListItem
                        label={fileName ?? i18n.t('Loading…')}
                        onRemove={handleRemove}
                        removeText={i18n.t('Remove')}
                    />
                )}
            </FileList>
        </Field>
    )
}

const ImagePreview = ({ src }: { src: string }) => {
    const [failed, setFailed] = useState(false)
    if (failed) {
        return null
    }
    return (
        <img
            className={css.imagePreview}
            src={src}
            alt={i18n.t('Preview of current image')}
            onError={() => setFailed(true)}
        />
    )
}
