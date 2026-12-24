// LoginWin.cpp:63-73 and JoinServerProtocol.cpp:77-171 preserve case and use ten-byte fields.
export function loginInputError(id: string, password: string): string | undefined {
  if (id.length > 10) return 'ID tối đa 10 ký tự. Hãy kiểm tra lại.';
  if (password.length > 10) return 'Mật khẩu tối đa 10 ký tự. Hãy kiểm tra lại.';
  if (/\s/.test(id) || /\s/.test(password)) return 'Hãy kiểm tra khoảng trắng trong ID và mật khẩu.';
  if (/[^\x21-\x7e]/.test(id) || /[^\x21-\x7e]/.test(password)) {
    return 'Có ký tự không hỗ trợ. Hãy tắt bộ gõ tiếng Việt.';
  }
}
