/** ******************************************************************************
 *  (c) 2018 - 2026 Zondax AG
 *
 *  Licensed under the Apache License, Version 2.0 (the "License");
 *  you may not use this file except in compliance with the License.
 *  You may obtain a copy of the License at
 *
 *      http://www.apache.org/licenses/LICENSE-2.0
 *
 *  Unless required by applicable law or agreed to in writing, software
 *  distributed under the License is distributed on an "AS IS" BASIS,
 *  WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *  See the License for the specific language governing permissions and
 *  limitations under the License.
 ******************************************************************************* */
import Transport from '@ledgerhq/hw-transport'
import { log } from '@ledgerhq/logs'
import axios from 'axios'

/**
 * Transport that sends APDUs to the Speculos HTTP endpoint.
 *
 * It does what HttpTransport from @ledgerhq/hw-transport-http did. That package
 * is no longer published and pins old axios and ws versions, which every
 * project using Zemu then inherited.
 *
 * Requests are not retried: sending an APDU twice is not safe.
 */
export default class HttpTransport extends Transport {
  private readonly url: string

  constructor(url: string) {
    super()
    this.url = url
  }

  /** Resolves with a transport once `url` answers, and rejects otherwise. */
  static async open(url: string, timeout = 5000): Promise<HttpTransport> {
    const response = await axios({ url, timeout })
    if (response.status !== 200) {
      throw new Error(`failed to access HttpTransport(${url}): status ${response.status}`)
    }
    return new HttpTransport(url)
  }

  async exchange(apdu: Buffer): Promise<Buffer> {
    const apduHex = apdu.toString('hex')
    log('apdu', `=> ${apduHex}`)

    const response = await axios({
      method: 'POST',
      url: this.url,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      data: JSON.stringify({ apduHex }),
    })
    if (response.status !== 200) {
      throw new Error(`failed to communicate to server. code=${response.status}`)
    }

    const body = response.data
    if (body.error) throw body.error

    log('apdu', `<= ${body.data}`)
    return Buffer.from(body.data, 'hex')
  }

  setScrambleKey(): void {}

  close(): Promise<void> {
    return Promise.resolve()
  }
}
