import { mount } from 'svelte';
import App from './App.svelte';
import './styles/base.css';
import './styles/menu.css';
import './styles/sketch.css';
import './styles/recipe.css';
import './styles/editor.css';

const target = document.getElementById('app');
if (!target) throw new Error('#app element missing from index.html');

export default mount(App, { target });
