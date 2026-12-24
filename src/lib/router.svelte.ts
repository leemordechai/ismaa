// Plain #names only (Artifacts pass nothing else to the address bar).
export type Route =
	| { view: 'path' | 'review' | 'talk' | 'words' | 'options' }
	| { view: 'unit'; unit: string }
	| { view: 'lesson'; unit: string; n: number };

export function parse(hash: string): Route {
	const h = hash.replace(/^#/, '');
	const lesson = /^(unit-\d\d)-lesson-(\d+)$/.exec(h);
	if (lesson) return { view: 'lesson', unit: lesson[1], n: Number(lesson[2]) };
	if (/^unit-\d\d$/.test(h)) return { view: 'unit', unit: h };
	if (h === 'review' || h === 'talk' || h === 'words' || h === 'options') return { view: h };
	return { view: 'path' };
}

class Router {
	route = $state<Route>(parse(location.hash));
	constructor() {
		addEventListener('hashchange', () => {
			this.route = parse(location.hash);
			scrollTo(0, 0);
		});
	}
}

export const router = new Router();
