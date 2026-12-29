import type { BetterFetchOption } from "./types";

export type typeOrTypeReturning<T> = T | (() => T);
/**
 * Bearer token authentication
 *
 * the value of `token` will be added to a header as
 * `auth: Bearer token`,
 */
export type Bearer = {
	type: "Bearer";
	token: typeOrTypeReturning<string | undefined | Promise<string | undefined>>;
};

/**
 * Basic auth
 */
export type Basic = {
	type: "Basic";
	username: typeOrTypeReturning<string | undefined>;
	password: typeOrTypeReturning<string | undefined>;
};

/**
 * Custom auth
 *
 * @param prefix - prefix of the header
 * @param value - value of the header
 *
 * @example
 * ```ts
 * {
 *  type: "Custom",
 *  prefix: "Token",
 *  value: "token"
 * }
 * ```
 */
export type Custom = {
	type: "Custom";
	prefix: typeOrTypeReturning<string | undefined>;
	value: typeOrTypeReturning<string | undefined>;
};

export type Auth = Bearer | Basic | Custom;

export const getAuthHeader = async (options?: BetterFetchOption) => {
	const headers: Record<string, string> = {};
	const getValue = async (
		value: typeOrTypeReturning<
			string | undefined | Promise<string | undefined>
		>,
	) => (typeof value === "function" ? await value() : value);
	if (options?.auth) {
		if (options.auth.type === "Bearer") {
			const token = await getValue(options.auth.token);
			if (!token) {
				return headers;
			}
			headers["authorization"] = `Bearer ${token}`;
		} else if (options.auth.type === "Basic") {
			const [username, password] = await Promise.all([
				getValue(options.auth.username),
				getValue(options.auth.password),
			]);
			if (username == null || password == null || (!username && !password)) {
				return headers;
			}
			// RFC 7617: encode the credentials as UTF-8 before base64
			const bytes = new TextEncoder().encode(`${username}:${password}`);
			const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join("");
			headers["authorization"] = `Basic ${btoa(binary)}`;
		} else if (options.auth.type === "Custom") {
			const [prefix, value] = await Promise.all([
				getValue(options.auth.prefix),
				getValue(options.auth.value),
			]);
			if (!value) {
				return headers;
			}
			headers["authorization"] = `${prefix ?? ""} ${value}`;
		}
	}
	return headers;
};
