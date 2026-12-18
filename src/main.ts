import { mount } from 'svelte';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/bricolage-grotesque';
import './app.css';
import App from './App.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('The application root is missing.');

mount(App, { target });
