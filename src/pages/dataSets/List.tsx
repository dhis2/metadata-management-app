import { useConfig } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { MenuItem, IconFileDocument16 } from '@dhis2/ui'
import React from 'react'
import { ExtraActionProps } from '../../components/sectionList/listActions/SectionListActions'
import { DefaultSectionList } from '../DefaultSectionList'

const DownloadPDF = ({ model, onClose }: ExtraActionProps) => {
    const { baseUrl } = useConfig()
    const pdfUrl = `${baseUrl}/api/pdfForm/dataSet/${model.id}`
    return (
        <MenuItem
            dense
            label={i18n.t('Get PDF for data entry')}
            icon={<IconFileDocument16 />}
            href={pdfUrl}
            onClick={() => {
                // neccessary because MenuItem prevents default onClick if one is provided
                window.open(pdfUrl, '_blank')
                onClose()
            }}
        />
    )
}

export const Component = () => <DefaultSectionList ExtraAction={DownloadPDF} />
