


const {retry} = require('./retryHelper');

const request = (url, headers, body, method = 'POST') =>  fetch(url, {
    method: method,
    body: body ? JSON.stringify(body) : undefined,
    // native fetch (undici) throws on `headers: null`; node-fetch tolerated it. Normalise null -> undefined.
    headers: headers || undefined,
    keepalive: true
  });

const isExpectedStatus = (actualStatus, expectedStatus) => {
  return Array.isArray(expectedStatus)
    ? expectedStatus.includes(actualStatus)
    : actualStatus === expectedStatus;
};

const expectedStatusMessage = (expectedStatus) => {
  return Array.isArray(expectedStatus) ? expectedStatus.join(', ') : expectedStatus;
};

// CCD answers a callback that returned errors with 422 and an empty statusText, so a failure
// reported from statusText alone says nothing at all. The body carries the callbackErrors that
// name the problem, so read it before throwing. Cloned so the caller can still read the stream.
const unexpectedStatusError = async (response, expectedStatus) => {
  let detail = '';
  try {
    const text = await response.clone().text();
    if (text) {
      detail = `, body: ${text.slice(0, 2000)}`;
    }
  } catch (ignored) {
    detail = ', body: <could not be read>';
  }
  return new Error(`Expected status: ${expectedStatusMessage(expectedStatus)}, actual status: ${response.status}, `
    + `message: ${response.statusText}, url: ${response.url}${detail}`);
};

const retriedRequest = async (url, headers, body, method = 'POST', expectedStatus = 200) => {
  return retry(() => {
    return request(url, headers, body, method).then(async response => {
      if (!isExpectedStatus(response.status, expectedStatus)) {
        throw await unexpectedStatusError(response, expectedStatus);
      }
      return response;
    });
  });
};

const retriedRequestFor201 = async (url, headers, body, method = 'POST', expectedStatus = 201) => {
  return retry(() => {
    return request(url, headers, body, method).then(async response => {
      if (!isExpectedStatus(response.status, expectedStatus)) {
        throw await unexpectedStatusError(response, expectedStatus);
      }
      return response;
    });
  });
};

const retriedRequestFor400 = async (url, headers, body, method = 'POST', expectedStatus = 400) => {
  return retry(() => {
    return request(url, headers, body, method).then(async response => {
      if (!isExpectedStatus(response.status, expectedStatus)) {
        throw await unexpectedStatusError(response, expectedStatus);
      }
      return response;
    });
  });
};

const retriedJsonRequest = async (url, headers, body, method = 'POST', expectedStatus = 200) => {
  return retry(() => {
    return request(url, headers, body, method).then(async response => {
      if (!isExpectedStatus(response.status, expectedStatus)) {
        throw await unexpectedStatusError(response, expectedStatus);
      }

      const responseText = await response.text();
      let responseBody;

      try {
        responseBody = JSON.parse(responseText);
      } catch (err) {
        throw new Error(`Failed to parse JSON response from ${response.url}: ${err.message}`, { cause: err });
      }

      return {
        status: response.status,
        statusText: response.statusText,
        url: response.url,
        headers: response.headers,
        json: async () => responseBody,
        text: async () => JSON.stringify(responseBody)
      };
    });
  });
};

const retriedFormRequest = async (url, headers, body, method = 'POST', expectedStatus = 200) => {
  return retry(() => {
    return fetch(url, {
      method,
      body,
      headers: headers || undefined,
      keepalive: true
    }).then(async response => {
      if (!isExpectedStatus(response.status, expectedStatus)) {
        throw await unexpectedStatusError(response, expectedStatus);
      }
      return response;
    });
  });
};

module.exports = {
  request,
  retriedRequest,
  retriedRequestFor400,
  retriedRequestFor201,
  retriedJsonRequest,
  retriedFormRequest
};
