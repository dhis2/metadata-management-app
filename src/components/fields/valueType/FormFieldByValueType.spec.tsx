import { render, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'
import { Form, FormSpy } from 'react-final-form'
import type { ValueType } from '../../../lib'
import { useSystemOrgUnitsStore } from '../../../lib/systemOrgUnits/systemOrgUnitsStore'
import TestComponentWithRouter, {
    CustomData,
} from '../../../testUtils/TestComponentWithRouter'
import { OrganisationUnit } from '../../../types/generated'
import { FormFieldByValueType } from './FormFieldByValueType'

const renderField = ({
    valueType,
    initialValue = '',
    required = false,
    customData = {},
}: {
    valueType: ValueType
    initialValue?: string
    required?: boolean
    customData?: CustomData
}) => {
    const screen = render(
        <TestComponentWithRouter path="/test" customData={customData}>
            <Form onSubmit={jest.fn()} initialValues={{ attr: initialValue }}>
                {() => (
                    <>
                        <FormFieldByValueType
                            name="attr"
                            label="My attribute"
                            valueType={valueType}
                            required={required}
                        />
                        <FormSpy subscription={{ values: true }}>
                            {({ values }) => (
                                <span data-test="value">
                                    {JSON.stringify(values.attr ?? '')}
                                </span>
                            )}
                        </FormSpy>
                    </>
                )}
            </Form>
        </TestComponentWithRouter>
    )
    const getValue = () =>
        JSON.parse(screen.getByTestId('value').textContent ?? '""')
    return { screen, getValue }
}

describe('FormFieldByValueType', () => {
    describe('BOOLEAN', () => {
        it('renders Yes/No radios with no value selected by default', async () => {
            const { screen, getValue } = renderField({ valueType: 'BOOLEAN' })

            const yes = await screen.findByRole('radio', { name: 'Yes' })
            const no = screen.getByRole('radio', { name: 'No' })
            expect(yes).not.toBeChecked()
            expect(no).not.toBeChecked()
            expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
            expect(getValue()).toBe('')
        })

        it('can select Yes, No and clear back to empty', async () => {
            const user = userEvent.setup()
            const { screen, getValue } = renderField({ valueType: 'BOOLEAN' })

            await user.click(await screen.findByRole('radio', { name: 'Yes' }))
            expect(getValue()).toBe('true')

            await user.click(screen.getByRole('radio', { name: 'No' }))
            expect(getValue()).toBe('false')
            expect(screen.getByRole('radio', { name: 'No' })).toBeChecked()

            await user.click(screen.getByRole('button', { name: 'Clear' }))
            expect(getValue()).toBe('')
            expect(screen.getByRole('radio', { name: 'No' })).not.toBeChecked()
        })

        it('does not offer to clear the value when required', async () => {
            const user = userEvent.setup()
            const { screen, getValue } = renderField({
                valueType: 'BOOLEAN',
                required: true,
            })

            await user.click(await screen.findByRole('radio', { name: 'Yes' }))
            expect(getValue()).toBe('true')
            expect(
                screen.queryByRole('button', { name: 'Clear' })
            ).not.toBeInTheDocument()
        })

        it('shows a saved "false" value as No', async () => {
            const { screen } = renderField({
                valueType: 'BOOLEAN',
                initialValue: 'false',
            })
            expect(
                await screen.findByRole('radio', { name: 'No' })
            ).toBeChecked()
        })
    })

    describe('FILE_RESOURCE and IMAGE', () => {
        it('uploads a file and stores the file resource id', async () => {
            // FileInput defaults to accept="*", which user-event would treat as a mime filter
            const user = userEvent.setup({ applyAccept: false })
            const createFileResource = jest.fn(() =>
                Promise.resolve({
                    response: {
                        fileResource: { id: 'fileRes1234', name: 'doc.pdf' },
                    },
                })
            )
            const { screen, getValue } = renderField({
                valueType: 'FILE_RESOURCE',
                customData: { fileResources: createFileResource },
            })

            const input = screen.container.querySelector(
                'input[type="file"]'
            ) as HTMLInputElement
            expect(input).toBeInTheDocument()
            expect(screen.queryByRole('combobox')).not.toBeInTheDocument()

            await user.upload(
                input,
                new File(['content'], 'doc.pdf', { type: 'application/pdf' })
            )

            await waitFor(() => expect(getValue()).toBe('fileRes1234'))
            expect(createFileResource).toHaveBeenCalledWith(
                'create',
                expect.objectContaining({
                    data: expect.objectContaining({ domain: 'DOCUMENT' }),
                }),
                expect.anything()
            )
            expect(screen.getByText('doc.pdf')).toBeInTheDocument()

            await user.click(screen.getByText('Remove'))
            expect(getValue()).toBe('')
        })

        it('shows the name of a previously saved file', async () => {
            const { screen } = renderField({
                valueType: 'FILE_RESOURCE',
                initialValue: 'savedFile12',
                customData: {
                    fileResources: { id: 'savedFile12', name: 'saved.txt' },
                },
            })
            expect(await screen.findByText('saved.txt')).toBeInTheDocument()
        })

        it('renders an image upload for IMAGE', async () => {
            const { screen } = renderField({ valueType: 'IMAGE' })
            const input = screen.container.querySelector(
                'input[type="file"]'
            ) as HTMLInputElement
            expect(input).toHaveAttribute('accept', 'image/*')
            expect(screen.getByText('Upload image')).toBeInTheDocument()
            expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
        })
    })

    describe('ORGANISATION_UNIT', () => {
        const root = {
            id: 'rootOrgUnit',
            path: '/rootOrgUnit',
            displayName: 'Sierra Leone',
        }
        beforeEach(() => {
            useSystemOrgUnitsStore
                .getState()
                .setOrganisationUnits([root] as unknown as OrganisationUnit[])
        })

        it('renders a tree and resolves the saved org unit', async () => {
            const { screen, getValue } = renderField({
                valueType: 'ORGANISATION_UNIT',
                initialValue: 'childOrgUnit',
                customData: {
                    organisationUnits: (
                        _type: string,
                        { id }: { id?: string }
                    ) => {
                        if (id === 'childOrgUnit') {
                            return Promise.resolve({
                                id: 'childOrgUnit',
                                path: '/rootOrgUnit/childOrgUnit',
                                displayName: 'Bo',
                            })
                        }
                        return Promise.resolve({
                            ...root,
                            children: 0,
                        })
                    },
                },
            })

            const tree = await screen.findByTestId('attr-orgunit-tree')
            await waitFor(() =>
                expect(
                    within(tree).getByTestId('dhis2-uiwidgets-orgunittree-node')
                ).toBeInTheDocument()
            )
            expect(screen.getByText('Selected: Bo')).toBeInTheDocument()
            expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
            expect(getValue()).toBe('childOrgUnit')
        })

        it('selects an org unit and deselects it when clicked again', async () => {
            const user = userEvent.setup()
            const { screen, getValue } = renderField({
                valueType: 'ORGANISATION_UNIT',
                customData: {
                    organisationUnits: () =>
                        Promise.resolve({ ...root, children: 0 }),
                },
            })

            const tree = await screen.findByTestId('attr-orgunit-tree')
            const rootLabel = await within(tree).findByText('Sierra Leone')

            await user.click(rootLabel)
            expect(getValue()).toBe('rootOrgUnit')
            expect(screen.getByText('Selected: Sierra Leone')).toBeVisible()

            await user.click(rootLabel)
            expect(getValue()).toBe('')
        })
    })
})
