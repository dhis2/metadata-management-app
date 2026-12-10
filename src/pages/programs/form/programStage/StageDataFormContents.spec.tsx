import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { FormApi } from 'final-form'
import arrayMutators from 'final-form-arrays'
import React from 'react'
import { Form } from 'react-final-form'
import { MemoryRouter } from 'react-router-dom'
import { ComponentWithProvider } from '../../../../testUtils/TestComponentWithRouter'
import { StageDataFormContents } from './StageDataFormContents'

const renderingOptions = [
    {
        clazz: 'org.hisp.dhis.program.ProgramStageDataElement',
        valueType: 'TEXT',
        hasOptionSet: false,
        renderingTypes: ['DEFAULT', 'GS1_DATAMATRIX', 'QR_CODE'],
    },
    {
        clazz: 'org.hisp.dhis.program.ProgramStageDataElement',
        valueType: 'DATE',
        hasOptionSet: false,
        renderingTypes: ['DEFAULT'],
    },
]

const makePsdes = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
        id: `psde${i}`,
        dataElement: {
            id: `de${i}`,
            displayName: `Data element ${i}`,
            valueType: i === 0 ? 'DATE' : 'TEXT',
        },
        compulsory: false,
        displayInReports: false,
        allowFutureDate: false,
        skipAnalytics: false,
        skipSynchronization: false,
        // leave renderType unset on some rows, as in real data
        ...(i % 2 === 0 && {
            renderType: {
                DESKTOP: { type: 'DEFAULT' },
                MOBILE: { type: 'DEFAULT' },
            },
        }),
    }))

const renderStageData = (count: number) => {
    let formApi: FormApi | undefined
    const queryClient = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    })

    const screen = render(
        <ComponentWithProvider
            dataForCustomProvider={{
                'staticConfiguration/renderingOptions': renderingOptions,
                dataElements: {
                    pager: { page: 1, pageCount: 1, total: 0, pageSize: 50 },
                    dataElements: [],
                },
            }}
        >
            <MemoryRouter>
                <QueryClientProvider client={queryClient}>
                    <Form
                        onSubmit={jest.fn()}
                        mutators={{ ...arrayMutators }}
                        initialValues={{
                            programStageDataElements: makePsdes(count),
                        }}
                        render={({ form }) => {
                            formApi = form
                            return (
                                <StageDataFormContents
                                    name="data"
                                    sectionLabel="Data"
                                />
                            )
                        }}
                    />
                </QueryClientProvider>
            </MemoryRouter>
        </ComponentWithProvider>
    )
    return { screen, getForm: () => formApi as FormApi }
}

const getRow = (screen: ReturnType<typeof render>, displayName: string) =>
    within(screen.getByTestId('dhis2-uicore-tablebody'))
        .getByText(displayName)
        .closest('tr') as HTMLElement

describe('StageDataFormContents', () => {
    it('renders one row per program stage data element', () => {
        const { screen } = renderStageData(400)
        const bodyRows = screen
            .getByTestId('dhis2-uicore-tablebody')
            .querySelectorAll('tr')
        expect(bodyRows).toHaveLength(400)
    })

    it('does not register a final-form field per table cell', () => {
        const { getForm } = renderStageData(400)
        expect(getForm().getRegisteredFields()).toEqual([
            'programStageDataElements',
        ])
    })

    it('writes checkbox changes to the right data element', async () => {
        const user = userEvent.setup()
        const { screen, getForm } = renderStageData(5)
        const row = getRow(screen, 'Data element 3')
        const [compulsory, , skipAnalytics] =
            within(row).getAllByRole('checkbox')

        await user.click(compulsory)
        await user.click(skipAnalytics)

        const values = getForm().getState().values.programStageDataElements
        expect(values[3].compulsory).toBe(true)
        expect(values[3].skipAnalytics).toBe(true)
        expect(values[3].displayInReports).toBe(false)
        expect(values[2].compulsory).toBe(false)
        expect(within(row).getAllByRole('checkbox')[0]).toBeChecked()
        expect(getForm().getState().dirty).toBe(true)
    })

    it('only enables allow future date for DATE data elements', () => {
        const { screen } = renderStageData(3)
        const dateRow = getRow(screen, 'Data element 0')
        const textRow = getRow(screen, 'Data element 1')
        expect(within(dateRow).getAllByRole('checkbox')[4]).toBeEnabled()
        expect(within(textRow).getAllByRole('checkbox')[4]).toBeDisabled()
    })

    it('writes a complete renderType when changing a render type', async () => {
        const user = userEvent.setup()
        const { screen, getForm } = renderStageData(3)
        // row 1 has no renderType and must show DEFAULT
        const row = getRow(screen, 'Data element 1')
        await waitFor(() =>
            expect(
                within(row).getAllByTestId('dhis2-uicore-select-input')[0]
            ).toHaveTextContent('Default')
        )

        await user.click(
            within(row).getAllByTestId('dhis2-uicore-select-input')[0]
        )
        await user.click(await screen.findByText('Qr code'))

        const values = getForm().getState().values.programStageDataElements
        expect(values[1].renderType).toEqual({
            DESKTOP: { type: 'QR_CODE' },
            MOBILE: { type: 'DEFAULT' },
        })
        expect(values[0].renderType).toEqual({
            DESKTOP: { type: 'DEFAULT' },
            MOBILE: { type: 'DEFAULT' },
        })
    })
})
