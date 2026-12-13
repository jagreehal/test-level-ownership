import { setProjectAnnotations } from '@storybook/react-vite'
import { beforeAll } from 'vitest'
import * as preview from './.storybook/preview'

// Gives composeStories() the same decorators, MSW loader and stylesheet the
// Storybook runner applies. Skip this and composed stories render bare, without
// the providers or the mocked API. See README → Where the claim lives.
const annotations = setProjectAnnotations([preview])

beforeAll(annotations.beforeAll)
