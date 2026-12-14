import {expect} from "chai";
import {runProgram} from "./syntax";

describe("syntax.ts, READ-ONLY class and interface attributes", () => {
  it("error, writing static READ-ONLY attribute from START-OF-SELECTION (#2611)", () => {
    const abap = `
CLASS lcl DEFINITION.
  PUBLIC SECTION.
    CLASS-DATA foo TYPE i READ-ONLY.
ENDCLASS.
CLASS lcl IMPLEMENTATION.
ENDCLASS.

START-OF-SELECTION.
  lcl=>foo = 2.`;
    const issues = runProgram(abap);
    expect(issues.length).to.equal(1);
    expect(issues[0]?.getMessage()).to.equal(`"foo" cannot be modified, it is readonly`);
  });

  it("error, writing instance/structure/interface READ-ONLY attributes from outside", () => {
    const abap = `
INTERFACE lif.
  DATA ro TYPE i READ-ONLY.
ENDINTERFACE.
CLASS lcl DEFINITION.
  PUBLIC SECTION.
    INTERFACES lif.
    TYPES: BEGIN OF ty_s,
             comp TYPE i,
           END OF ty_s.
    DATA bar TYPE i READ-ONLY.
    DATA struc TYPE ty_s READ-ONLY.
    DATA: BEGIN OF inline_struc READ-ONLY,
            field TYPE i,
          END OF inline_struc.
ENDCLASS.
CLASS lcl IMPLEMENTATION.
ENDCLASS.

START-OF-SELECTION.
  DATA lo TYPE REF TO lcl.
  lo->bar = 1.
  lo->struc-comp = 2.
  lo->inline_struc-field = 3.
  lo->lif~ro = 4.
  CLEAR lo->bar.`;
    const issues = runProgram(abap);
    expect(issues.length).to.equal(5);
    expect(issues[0]?.getMessage()).to.equal(`"bar" cannot be modified, it is readonly`);
    expect(issues[1]?.getMessage()).to.equal(`"struc" cannot be modified, it is readonly`);
    expect(issues[2]?.getMessage()).to.equal(`"inline_struc" cannot be modified, it is readonly`);
    expect(issues[3]?.getMessage()).to.equal(`"lif~ro" cannot be modified, it is readonly`);
    expect(issues[4]?.getMessage()).to.equal(`"bar" cannot be modified, it is readonly`);
  });

  it("error, writing READ-ONLY attribute from an unrelated class", () => {
    const abap = `
CLASS lcl DEFINITION.
  PUBLIC SECTION.
    CLASS-DATA foo TYPE i READ-ONLY.
    DATA bar TYPE i READ-ONLY.
ENDCLASS.
CLASS lcl IMPLEMENTATION.
ENDCLASS.

CLASS lcl_other DEFINITION.
  PUBLIC SECTION.
    METHODS m.
ENDCLASS.
CLASS lcl_other IMPLEMENTATION.
  METHOD m.
    DATA lo TYPE REF TO lcl.
    lcl=>foo = 1.
    lo->bar = 2.
  ENDMETHOD.
ENDCLASS.`;
    const issues = runProgram(abap);
    expect(issues.length).to.equal(2);
    expect(issues[0]?.getMessage()).to.equal(`"foo" cannot be modified, it is readonly`);
    expect(issues[1]?.getMessage()).to.equal(`"bar" cannot be modified, it is readonly`);
  });

  it("ok, reading READ-ONLY and writing via dereferenced READ-ONLY ref or inside class/subclass/friend", () => {
    const abap = `
INTERFACE lif.
  DATA ro TYPE i READ-ONLY.
ENDINTERFACE.
CLASS lcl_sub DEFINITION DEFERRED.
CLASS lcl_friend DEFINITION DEFERRED.
CLASS lcl DEFINITION FRIENDS lcl_friend.
  PUBLIC SECTION.
    INTERFACES lif.
    CLASS-DATA foo TYPE i READ-ONLY.
    DATA bar TYPE i READ-ONLY.
    DATA dref TYPE REF TO i READ-ONLY.
    METHODS m.
ENDCLASS.
CLASS lcl IMPLEMENTATION.
  METHOD m.
    lcl=>foo = 1.
    me->bar = 2.
    me->lif~ro = 3.
  ENDMETHOD.
ENDCLASS.
CLASS lcl_sub DEFINITION INHERITING FROM lcl.
  PUBLIC SECTION.
    METHODS s.
ENDCLASS.
CLASS lcl_sub IMPLEMENTATION.
  METHOD s.
    lcl=>foo = 4.
    me->bar = 5.
    me->lif~ro = 6.
  ENDMETHOD.
ENDCLASS.
CLASS lcl_friend DEFINITION.
  PUBLIC SECTION.
    METHODS f.
ENDCLASS.
CLASS lcl_friend IMPLEMENTATION.
  METHOD f.
    DATA lo TYPE REF TO lcl.
    lcl=>foo = 7.
    lo->bar = 8.
  ENDMETHOD.
ENDCLASS.

START-OF-SELECTION.
  DATA lo TYPE REF TO lcl.
  DATA x TYPE i.
  x = lcl=>foo + lo->bar.
  lo->dref->* = 9.`;
    const issues = runProgram(abap);
    expect(issues.length).to.equal(0);
  });
});
