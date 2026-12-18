import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  resolveSafeRecruiterRedirect,
  resolveSafeStudentRedirect,
} from "./redirects";

describe("Safe Student & Recruiter Redirect Validation", () => {
  it("allows valid internal /student/... paths", () => {
    assert.equal(
      resolveSafeStudentRedirect("/student/dashboard"),
      "/student/dashboard"
    );
    assert.equal(resolveSafeStudentRedirect("/student/dsa"), "/student/dsa");
    assert.equal(
      resolveSafeStudentRedirect("/student/goals"),
      "/student/goals"
    );
  });

  it("blocks protocol-relative, external, and malformed student redirect targets", () => {
    assert.equal(resolveSafeStudentRedirect("//evil.com"), "/student/dashboard");
    assert.equal(
      resolveSafeStudentRedirect("/student//evil.com"),
      "/student/dashboard"
    );
    assert.equal(
      resolveSafeStudentRedirect("https://evil.com/student/dsa"),
      "/student/dashboard"
    );
    assert.equal(resolveSafeStudentRedirect(null), "/student/dashboard");
  });

  it("allows valid /recruiter/... paths and blocks auth/external redirects", () => {
    assert.equal(
      resolveSafeRecruiterRedirect("/recruiter/jobs"),
      "/recruiter/jobs"
    );
    assert.equal(
      resolveSafeRecruiterRedirect("/recruiter/candidates"),
      "/recruiter/candidates"
    );
    assert.equal(
      resolveSafeRecruiterRedirect("/recruiter/login"),
      "/recruiter/dashboard"
    );
    assert.equal(
      resolveSafeRecruiterRedirect("https://evil.com/recruiter/jobs"),
      "/recruiter/dashboard"
    );
  });
});
