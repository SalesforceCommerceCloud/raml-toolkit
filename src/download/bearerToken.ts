/*
 * Copyright (c) 2020, salesforce.com, inc.
 * All rights reserved.
 * SPDX-License-Identifier: BSD-3-Clause
 * For full license text, see the LICENSE file in the repo root or https://opensource.org/licenses/BSD-3-Clause
 */
import { default as fetch, Response } from "make-fetch-happen";

const MULESOFT_LOGIN = "https://anypoint.mulesoft.com/accounts/login";

/**
 * @deprecated Anypoint Exchange stops receiving new API versions with release 27.1. May be removed in a future major version.
 */
export function getBearer(username: string, password: string): Promise<string> {
  return fetch(MULESOFT_LOGIN, {
    method: "post",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      username: username,
      password: password,
    }),
  }).then((response: Response) => {
    if (response.ok) {
      return response.json().then((json) => json["access_token"]);
    }

    switch (response.status) {
      case 401: {
        throw new Error("Invalid username/password");
      }
      default: {
        throw new Error(
          `Unknown Error ${response.status}: ${response.statusText}`
        );
      }
    }
  });
}
