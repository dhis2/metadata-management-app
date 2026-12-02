import { render, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import React from 'react'
import schemaMock from '../../__mocks__/schema/dataSets.json'
import { SECTIONS_MAP } from '../../lib'
import { testDataSet } from '../../testUtils/builders'
import {
    defaultUserDataStoreData,
    generateRenderer,
} from '../../testUtils/generateRenderer'
import TestComponentWithRouter from '../../testUtils/TestComponentWithRouter'
import { uiActions } from '../../testUtils/uiActions'
import { generateDefaultListTests } from '../defaultListTests'
import { Component } from './List'

const section = SECTIONS_MAP.dataSet
const mockSchema = schemaMock
const ComponentToTest = Component
const generateRandomElement = testDataSet
const customData = {}

generateDefaultListTests({
    section,
    mockSchema,
    ComponentToTest,
    generateRandomElement,
    customData,
})

xdescribe('Data sets additional tests', () => {
    it('should filter by form type', () => {})
})

describe('Data sets PDF download action', () => {
    const renderList = generateRenderer(
        { section, mockSchema },
        (routeOptions, { elements = [testDataSet(), testDataSet()] } = {}) => {
            const screen = render(
                <TestComponentWithRouter
                    path={`/${section.namePlural}`}
                    customData={{
                        [section.namePlural]: () => ({
                            [section.namePlural]: elements,
                            pager: {
                                page: 1,
                                total: elements.length,
                                pageSize: 20,
                                pageCount: 1,
                            },
                        }),
                        userDataStore: defaultUserDataStoreData,
                    }}
                    routeOptions={routeOptions}
                >
                    <Component />
                </TestComponentWithRouter>
            )
            return { screen, elements }
        }
    )

    it('has a link to download the data entry PDF for the selected data set', async () => {
        const { screen, elements } = await renderList()
        const tableRows = screen.getAllByTestId('section-list-row')
        const actionsMenu = await uiActions.openListElementActionsMenu(
            tableRows[1],
            screen
        )
        const expectedUrl = `http://dhis2-imaginary-test-server/api/pdfForm/dataSet/${elements[1].id}`

        const pdfLink = within(actionsMenu)
            .getByText('Get PDF for data entry')
            .closest('a')
        expect(pdfLink).toHaveAttribute('href', expectedUrl)

        const openSpy = jest
            .spyOn(window, 'open')
            .mockImplementation(() => null)
        await userEvent.click(pdfLink as HTMLElement)

        expect(openSpy).toHaveBeenCalledTimes(1)
        expect(openSpy).toHaveBeenCalledWith(expectedUrl, '_blank')
        openSpy.mockRestore()
    })
})
